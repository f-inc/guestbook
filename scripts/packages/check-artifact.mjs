import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { sha256 } from './provenance.mjs';
export async function checkArtifact(directory, kind, options = {}) {
  const manifest = JSON.parse(await readFile(path.join(directory, 'guestbook-release.json'), 'utf8'));
  if (manifest.schemaVersion !== 1 || manifest.compatibility?.protocol !== 1 || !/^guestbook-[a-f0-9]{12}$/.test(manifest.releaseId) || !/^[a-f0-9]{40}$/.test(manifest.source?.commit)) throw Error('Unsupported Guestbook release manifest.');
  if (manifest.releaseId !== `guestbook-${manifest.source.commit.slice(0, 12)}` || !/^[a-f0-9]{64}$/.test(manifest.compatibility.schemaModelsSha256 ?? '') || !/^[a-f0-9]{64}$/.test(manifest.compatibility.databaseContractSha256 ?? '')) throw Error('Release provenance is incomplete.');
  if (manifest.source.dirty !== false && !(options.allowDirty && manifest.source.dirty === true)) throw Error('Uncommitted source artifacts cannot be propagated.');
  const pkg = manifest.packages[kind];
  if (!pkg || pkg.name !== `@finc/guestbook-${kind}` || path.basename(pkg.file) !== pkg.file || !/^[a-z0-9._-]+\.tgz$/.test(pkg.file)) throw Error('Unexpected Guestbook package.');
  const archive = path.join(directory, pkg.file);
  if (sha256(await readFile(archive)) !== pkg.sha256) throw Error('Guestbook artifact checksum mismatch.');
  const entries = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split('\n');
  if (entries.some(name => !name.startsWith('package/') || name.split('/').includes('..') || /(^|\/)\.env(?:\.|$)/.test(name))) throw Error('Unexpected package contents.');
  const listing = execFileSync('tar', ['-tvzf', archive], { encoding: 'utf8' });
  if (listing.split('\n').some(line => /^[lh]/.test(line))) throw Error('Package links are not permitted.');
  const metadata = JSON.parse(execFileSync('tar', ['-xOzf', archive, 'package/package.json'], { encoding: 'utf8' }));
  if (metadata.name !== pkg.name || metadata.version !== pkg.version || metadata.scripts?.postinstall || metadata.scripts?.preinstall || metadata.scripts?.install || metadata.scripts?.prepare) throw Error('Guestbook package metadata mismatch.');
  return { manifest, pkg, archive };
}

export function requiresSchemaReview(previous, next) {
  return !previous || previous.source?.dirty !== false || previous.compatibility?.protocol !== next.compatibility.protocol || previous.compatibility?.schemaModelsSha256 !== next.compatibility.schemaModelsSha256 || previous.compatibility?.databaseContractSha256 !== next.compatibility.databaseContractSha256;
}
