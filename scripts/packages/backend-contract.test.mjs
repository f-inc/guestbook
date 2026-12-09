import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
// Explicit synthetic settings. No application dotenv is loaded and no database is queried.
process.env.GUESTBOOK_DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/test?schema=guestbook';
process.env.GUESTBOOK_WORKSPACE_KEY = 'synthetic-workspace-key';
process.env.GUESTBOOK_NATIVE_GUESTBOOK_IDENTITY_MODE = 'legacy';
process.env.GUESTBOOK_NATIVE_LUMA_API_KEY = 'synthetic-provider-key';
process.env.GUESTBOOK_NATIVE_DB_HANDOFF_ENABLED = 'false';
const api = await import('../../packages/backend/dist/index.js');
test('shared backend retains legacy exports and explicitly exposes only the authenticated change stream', () => {
  for (const name of ['dispatchGuestbookRequest', 'dispatchGuestbookIntegrationRequest', 'closeGuestbookDatabase', 'withGuestbookScope']) assert.equal(typeof api[name], 'function');
  assert.deepEqual(api.guestbookNativeMethods['luma/changes'], ['GET']);
  assert.equal(api.guestbookNativeMethods['luma/webhooks'], undefined);
});
test('unauthorized tag and stream requests fail before any database or provider access', async () => {
  for (const path of ['tags', 'luma/changes']) {
    const response = await api.dispatchGuestbookRequest(new Request(`https://guestbook.example.test/api/${path}`), { waitUntil() { throw Error('No tasks may be scheduled'); } });
    assert.equal(response.status, 401);
  }
  const missing = await api.dispatchGuestbookRequest(new Request('https://guestbook.example.test/api/private'), { waitUntil() {} });
  assert.equal(missing.status, 404);
});
test('portable backend bundle contains the new labels and no build-machine paths', async () => {
  const js = await readFile(new URL('../../packages/backend/dist/index.js', import.meta.url), 'utf8');
  assert.match(js, /No Show/);
  assert.match(js, /Never Show/);
  assert.equal(/\/Users\/|\/home\/[a-z0-9._-]+\//.test(js), false, 'Bundle must not contain build-machine paths');
  const client = await readFile(new URL('../../packages/backend/dist/generated/client/index.js', import.meta.url), 'utf8');
  assert.equal(/\/Users\/|\/home\/[a-z0-9._-]+\//.test(client), false, 'Client must not contain build-machine paths');
});


test('session keeps its legacy payload and advertises safe indexed fallback when notifications are not configured', async () => {
  const clientKey = '__guestbookPrismaClientV9';
  const old = globalThis[clientKey];
  const oldUrl = process.env.GUESTBOOK_NATIVE_DB_NOTIFY_URL;
  globalThis[clientKey] = { $queryRaw: async () => [{ schema: 'guestbook' }] };
  process.env.GUESTBOOK_NATIVE_DB_NOTIFY_URL = 'postgresql://test:test@127.0.0.1:6543/test?pgbouncer=true';
  try {
    const response = await api.dispatchGuestbookRequest(new Request('https://guestbook.example.test/api/session', { headers: { 'x-guestbook-key': 'synthetic-workspace-key' } }), { waitUntil() {} });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true, identityMode: 'legacy', databaseSchema: 'guestbook', capabilities: { liveUpdates: false } });
    assert.equal(response.headers.get('x-guestbook-version'), '0.3.1');
    assert.match(response.headers.get('x-guestbook-source'), /^[a-f0-9]{40}$/);
  } finally {
    if (old === undefined) delete globalThis[clientKey]; else globalThis[clientKey] = old;
    if (oldUrl === undefined) delete process.env.GUESTBOOK_NATIVE_DB_NOTIFY_URL; else process.env.GUESTBOOK_NATIVE_DB_NOTIFY_URL = oldUrl;
  }
});

test('portable client includes engines for local, Linux and serverless deployments', async () => {
  for (const engine of ['libquery_engine-darwin-arm64.dylib.node', 'libquery_engine-debian-openssl-3.0.x.so.node', 'libquery_engine-rhel-openssl-3.0.x.so.node']) {
    const file = new URL('../../packages/backend/dist/generated/client/' + engine, import.meta.url);
    assert.ok((await stat(file)).size > 0, engine + ' must be included in the released client');
  }
});
