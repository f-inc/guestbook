import { mkdir, readFile, writeFile, copyFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkArtifact, requiresSchemaReview } from './check-artifact.mjs';
const get = (name) => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const directory = get('--release'), workspace = get('--workspace'), kind = get('--package');
if (!directory || !workspace || !['frontend', 'backend'].includes(kind)) throw Error('Supply --release, --workspace and --package frontend|backend.');
const { manifest, pkg, archive } = await checkArtifact(path.resolve(directory), kind, { allowDirty: process.argv.includes('--allow-dirty') });
const target = path.resolve(workspace);
const rootConfig = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8'));
if (!/^pnpm@\d+\.\d+\.\d+(?:\+.*)?$/.test(rootConfig.packageManager ?? '')) throw Error('Consumer must declare its pinned pnpm version.');
const names = (get('--manifests') ?? 'package.json').split(',');
const files = await Promise.all(names.map(async name => {
  const file = path.resolve(target, name);
  if (!file.startsWith(target + path.sep) || !name.endsWith('package.json')) throw Error('Invalid consumer manifest path.');
  const original = await readFile(file, 'utf8');
  return { file, original, config: JSON.parse(original) };
}));
const receiptPath = path.join(target, 'guestbook-release.json');
const previous = JSON.parse(await readFile(receiptPath, 'utf8').catch(() => 'null'));
let reviewedBaseline = null;
try { reviewedBaseline = JSON.parse(execFileSync('git', ['show', 'HEAD:guestbook-release.json'], { cwd: target, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch { /* Uncommitted local receipts are not an adoption baseline. */ }
if (previous && previous.releaseId === manifest.releaseId && previous.packages?.[kind]?.sha256 === pkg.sha256) { console.log('Guestbook artifact is already current.'); process.exit(0); }
const rel = `vendor/guestbook/${manifest.releaseId}/${pkg.file}`;
const dest = path.join(target, rel);
const oldArchive = await readFile(dest).catch(() => null);
if (oldArchive && !oldArchive.equals(await readFile(archive))) throw Error('An existing release ID cannot be overwritten with different artifact bytes.');
const lockPath = path.join(target, 'pnpm-lock.yaml');
const oldLock = await readFile(lockPath).catch(() => null);
try {
  await mkdir(path.dirname(dest), { recursive: true });
  await copyFile(archive, dest);
  for (const { file, config } of files) {
    config.dependencies ??= {};
    config.dependencies[pkg.name] = `file:./${path.relative(path.dirname(file), dest).split(path.sep).join('/')}`;
    // eslint-disable-next-line no-await-in-loop -- Keep manifest mutations ordered for rollback.
    await writeFile(file, JSON.stringify(config, null, 2) + '\n');
  }
  execFileSync('npm', ['exec', '--yes', `--package=${rootConfig.packageManager.split('+')[0]}`, '--', 'pnpm', 'install', '--lockfile-only', '--ignore-scripts'], { cwd: target, stdio: 'inherit' });
  await writeFile(receiptPath, JSON.stringify({ ...manifest, consumerPackage: kind, requiresManualSchemaReview: requiresSchemaReview(reviewedBaseline, manifest) }, null, 2) + '\n');
} catch (error) {
  for (const { file, original } of files) {
    // eslint-disable-next-line no-await-in-loop -- Restore manifests in the same deterministic order.
    await writeFile(file, original);
  }
  if (oldLock) await writeFile(lockPath, oldLock); else await rm(lockPath, { force: true });
  if (!oldArchive) await rm(dest, { force: true });
  throw error;
}
console.log(`Pinned ${pkg.name} to ${manifest.releaseId}; application adapters were preserved.`);
