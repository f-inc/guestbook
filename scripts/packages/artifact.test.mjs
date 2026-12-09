import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkArtifact, requiresSchemaReview } from './check-artifact.mjs';
import { sha256 } from './provenance.mjs';
test('consumer refuses tampered or uncommitted artifacts before installation', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'guestbook-artifact-test-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(path.join(dir, 'package'));
  await writeFile(path.join(dir, 'package/package.json'), JSON.stringify({ name: '@finc/guestbook-frontend', version: '0.2.0' }));
  execFileSync('tar', ['-czf', path.join(dir, 'frontend.tgz'), '-C', dir, 'package']);
  const bytes = await readFile(path.join(dir, 'frontend.tgz'));
  const manifest = { schemaVersion: 1, releaseId: 'guestbook-123456789abc', source: { commit: '123456789abc' + '0'.repeat(28), dirty: false }, compatibility: { protocol: 2, schemaModelsSha256: "c".repeat(64), databaseContractSha256: "e".repeat(64) }, packages: { frontend: { name: '@finc/guestbook-frontend', version: '0.2.0', file: 'frontend.tgz', sha256: sha256(bytes) } } };
  const save = () => writeFile(path.join(dir, 'guestbook-release.json'), JSON.stringify(manifest));
  await save();
  assert.equal((await checkArtifact(dir, 'frontend')).pkg.version, '0.2.0');
  manifest.source.dirty = true; await save();
  await assert.rejects(checkArtifact(dir, 'frontend'), /Uncommitted/);
  manifest.source.dirty = false;
  manifest.packages.frontend.sha256 = '0'.repeat(64); await save();
  await assert.rejects(checkArtifact(dir, 'frontend'), /checksum/);
  manifest.packages.frontend.sha256 = sha256(bytes);
  manifest.packages.frontend.file = '../frontend.tgz'; await save();
  await assert.rejects(checkArtifact(dir, 'frontend'), /Unexpected/);
});

test('development artifacts cannot establish an automatic schema-review baseline', () => {
  const next = { compatibility: { protocol: 2, schemaModelsSha256: 'c'.repeat(64), databaseContractSha256: 'e'.repeat(64) } };
  assert.equal(requiresSchemaReview(null, next), true);
  assert.equal(requiresSchemaReview({ source: { dirty: true }, ...next }, next), true);
  assert.equal(requiresSchemaReview({ source: { dirty: false }, ...next }, next), false);
  assert.equal(requiresSchemaReview({ source: { dirty: false }, compatibility: { ...next.compatibility, schemaModelsSha256: 'd'.repeat(64) } }, next), true);
  assert.equal(requiresSchemaReview({ source: { dirty: false }, compatibility: { ...next.compatibility, databaseContractSha256: 'f'.repeat(64) } }, next), true);
});
