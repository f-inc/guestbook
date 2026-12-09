import assert from 'node:assert/strict';
import test from 'node:test';
import { rolloutStatus } from './rollout-status.mjs';
const source = { commit: 'a'.repeat(40), dirty: false };
const manifest = { releaseId: 'guestbook-aaaaaaaaaaaa', source, packages: { backend: { sha256: 'b'.repeat(64) } } };
const registry = { consumers: [{ id: 'example-backend', package: 'backend', repositoryVariable: 'REPO', probeVariable: 'PROBE' }] };
const env = { REPO: 'example/backend', PROBE: 'https://api.example.test/api/guestbook/session' };
test('rollout verification distinguishes adopted code, reachable endpoints and actual loaded versions', async () => {
  const readReceipt = async () => manifest;
  const unauthorized = await rolloutStatus(manifest, registry, { env, readReceipt, fetcher: async () => new Response(null, { status: 401 }) });
  assert.equal(unauthorized.complete, false);
  assert.equal(unauthorized.consumers[0].adopted, true);
  const mismatch = await rolloutStatus(manifest, registry, { env, readReceipt, fetcher: async () => Response.json({ ok: true }) });
  assert.equal(mismatch.complete, false);
  const verified = await rolloutStatus(manifest, registry, { env, readReceipt, fetcher: async () => Response.json({}, { headers: { 'x-guestbook-source': source.commit } }) });
  assert.equal(verified.complete, true);
});
