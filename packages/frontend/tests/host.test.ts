import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { guestbookPath, guestbookStorageKey, requestGuestbook } from '../src/runtime';
import Workspace from '../dist/workspace.js';

test('host paths and storage preserve standalone defaults and isolate embedded state', () => {
  assert.equal(guestbookPath('', '/events'), '/events');
  assert.equal(guestbookPath('/guestbook', '/'), '/guestbook');
  assert.equal(guestbookPath('/guestbook', '/events?view=past'), '/guestbook/events?view=past');
  assert.equal(guestbookPath('/guestbook', '/guestbook/requests'), '/guestbook/requests');
  assert.equal(guestbookPath('/guestbook', 'https://events.example.test'), 'https://events.example.test');
  assert.equal(guestbookStorageKey('guestbook', 'guestbook.merge-outbox.v1'), 'guestbook.merge-outbox.v1');
  assert.equal(guestbookStorageKey('example.guestbook', 'guestbook.merge-outbox.v1'), 'example.guestbook.merge-outbox.v1');
  assert.throws(() => guestbookPath('//elsewhere.example.test', '/events'));
  assert.throws(() => guestbookStorageKey('../escape', 'guestbook.key'));
});
test('host requests strip shared keys and retain cancellation, body and caller headers', async () => {
  const controller = new AbortController();
  let count = 0;
  const request = async (path: string, init: RequestInit) => {
    count++;
    assert.equal(path, '/api/tags');
    const headers = new Headers(init.headers);
    assert.equal(headers.get('x-guestbook-key'), null);
    assert.equal(headers.get('x-guestbook-session-key'), null);
    assert.equal(headers.get('x-luma-session-token'), 'synthetic-session');
    assert.equal(init.signal, controller.signal);
    assert.equal(init.body, '{"name":"Example"}');
    return Response.json({ ok: true });
  };
  await requestGuestbook({ request }, 'synthetic-key', '/api/tags', { method: 'POST', signal: controller.signal, body: '{"name":"Example"}', headers: { 'x-guestbook-key': 'synthetic-key', 'x-guestbook-session-key': 'synthetic-legacy', 'x-luma-session-token': 'synthetic-session' } });
  for (const path of ['https://elsewhere.example.test/api/tags', '/api/%2e/tags', '/api/\\tags']) await assert.rejects(requestGuestbook({ request }, '', path));
  assert.equal(count, 1);
});
test('standalone requests retain the established shared-key contract', async t => {
  t.mock.method(globalThis, 'fetch', async (_path, init) => {
    assert.equal(new Headers(init.headers).get('x-guestbook-key'), 'synthetic-key');
    return Response.json({ ok: true });
  });
  await requestGuestbook({}, 'synthetic-key', '/api/session');
});
test('packaged workspace can render its backwards-compatible standalone gate without a host', () => {
  const html = renderToStaticMarkup(createElement(Workspace));
  assert.match(html, /Guestbook key/);
});


test('packaged entrypoints share their host context and never display a standalone key prompt in host mode', async () => {
  const { GuestbookProvider } = await import('../dist/index.js');
  const host = { request: async () => Response.json({ ok: true }), accessGate: createElement('p', null, 'Host session required') };
  const html = renderToStaticMarkup(createElement(GuestbookProvider, { host, children: createElement(Workspace) }));
  assert.match(html, /Host session required/);
  assert.doesNotMatch(html, /Guestbook key/);
});


test('scoped package styles include the utility classes required by the shared views', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8');
  assert.ok(css.includes(':where(.guestbook-surface) .flex'));
  assert.ok(css.includes(':where(.guestbook-surface) .topbar'));
  assert.equal(css.includes('/Users/'), false);
});
