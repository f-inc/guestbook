import { build } from 'esbuild';
import { sourceRevision } from './provenance.mjs';
import { mkdir, readFile, writeFile, rm, readdir, copyFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '../..');
const outdir = path.join(root, 'packages/backend/dist');
await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
const version = JSON.parse(await readFile(path.join(root, "packages/backend/package.json"), "utf8")).version;
await build({
  define: { __GUESTBOOK_VERSION__: JSON.stringify(version), __GUESTBOOK_COMMIT__: JSON.stringify(sourceRevision().commit) },
  absWorkingDir: root, entryPoints: ['packages/backend/src/index.ts'], outdir,
  bundle: true, platform: 'node', format: 'esm', target: 'node22', packages: 'external',
  plugins: [{ name: 'guestbook-host-runtime', setup(b) {
    b.onResolve({ filter: /^@prisma\/client$/ }, () => ({ path: '@finc/guestbook-backend/client', external: true }));
    b.onResolve({ filter: /^next\/server$/ }, () => ({ path: path.join(root, 'packages/backend/src/runtime/background.ts') }));
    b.onLoad({ filter: /\.[cm]?tsx?$/ }, async args => {
      if (!args.path.startsWith(path.join(root, 'app') + path.sep)) return;
      let source = await readFile(args.path, 'utf8');
      if (source.includes('process.env')) source = `import { guestbookEnvironment } from ${JSON.stringify(path.join(root, 'packages/backend/src/runtime/environment.ts'))};\n` + source.replaceAll('process.env', 'guestbookEnvironment');
      return { contents: source, loader: args.path.endsWith('tsx') ? 'tsx' : 'ts' };
    });
  }}],
});
let schema = await readFile(path.join(root, 'prisma/schema.prisma'), 'utf8');
schema = schema.replace('provider = "prisma-client-js"', 'provider = "prisma-client-js"\n  output = "./generated/client"\n  binaryTargets = ["darwin-arm64", "debian-openssl-3.0.x", "rhel-openssl-3.0.x"]');
schema = schema.replace('env("DB_URL")', 'env("GUESTBOOK_DATABASE_URL")');
const temp = path.join(outdir, '.build-schema.prisma');
await writeFile(temp, schema);
try { execFileSync(path.join(root, 'node_modules/.bin/prisma'), ['generate', '--schema', temp], { cwd: outdir, stdio: 'pipe', env: { ...process.env, GUESTBOOK_DATABASE_URL: 'postgresql://test:test@127.0.0.1:1/unused', PRISMA_HIDE_UPDATE_MESSAGE: 'true' } }); }
finally { await rm(temp, { force: true }); }
// Prisma includes build-machine output metadata. The engine resolves its actual directory at runtime.
async function portable(dir) { for (const e of await readdir(dir, { withFileTypes: true })) {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) await portable(p);
  else if (/\.(js|json|prisma|d\.ts)$/.test(e.name)) {
    const s = await readFile(p, 'utf8');
    await writeFile(p, s.replaceAll(root, '/guestbook-package'));
  }
} }
await portable(path.join(outdir, 'generated/client'));
await copyFile(path.join(root, 'node_modules/@prisma/client/LICENSE'), path.join(outdir, 'generated/client/LICENSE'));
await writeFile(path.join(outdir, 'index.d.ts'), `export declare const guestbookBackendRelease: { version: string; sourceCommit: string };
export declare const guestbookNativeMethods: Record<string, readonly string[]>;
export declare function withGuestbookScope<T>(operation: () => Promise<T>): Promise<T>;
export declare function validateGuestbookConfiguration(): void;
export declare function closeGuestbookDatabase(): Promise<void>;
export declare function dispatchGuestbookRequest(request: Request, options: { waitUntil: (task: Promise<unknown>) => void }): Promise<Response>;
export declare function dispatchGuestbookIntegrationRequest(request: Request): Promise<Response>;
`);
console.log('Built the shared Guestbook backend with its separate Prisma client.');
