import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { root, sha256, sourceRevision, modelFingerprint, databaseFingerprint } from './provenance.mjs';
const source = sourceRevision();
if (source.dirty && !process.argv.includes('--allow-dirty')) throw Error('Release requires a committed, clean source tree. Use --allow-dirty only for local compatibility testing.');
const outputArg = process.argv.indexOf('--output');
const releaseId = `guestbook-${source.commit.slice(0, 12)}`;
const out = path.resolve(outputArg >= 0 ? process.argv[outputArg + 1] : path.join(root, '.releases', releaseId));
await mkdir(out, { recursive: true });
execFileSync('npm', ['run', 'build:packages'], { cwd: root, stdio: 'inherit' });
const packages = {};
for (const kind of ['frontend', 'backend']) {
  const workspace = `@finc/guestbook-${kind}`;
  const [packed] = JSON.parse(execFileSync('npm', ['pack', '--ignore-scripts', '--json', '--workspace', workspace, '--pack-destination', out], { cwd: root, encoding: 'utf8' }));
  const bytes = await readFile(path.join(out, packed.filename));
  packages[kind] = { name: packed.name, version: packed.version, file: packed.filename, sha256: sha256(bytes), integrity: packed.integrity };
}
const manifest = { schemaVersion: 1, releaseId, source, compatibility: { protocol: 1, backendBeforeFrontend: true, schemaModelsSha256: await modelFingerprint(), databaseContractSha256: await databaseFingerprint() }, packages };
await writeFile(path.join(out, 'guestbook-release.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Created ${releaseId}: frontend and backend artifacts with source revision and SHA-256 checksums.`);
