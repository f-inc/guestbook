import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
test('public release publishes verified artifacts using only its own repository token', async () => {
  const text = await readFile(new URL('../../.github/workflows/shared-packages.yml', import.meta.url), 'utf8');
  const document = parseDocument(text);
  assert.deepEqual(document.errors, []);
  const workflow = document.toJS();
  assert.equal(workflow.jobs.release.needs, 'verify');
  assert.equal(workflow.jobs.release.permissions.contents, 'write');
  assert.match(text, /verify-release\.mjs/);
  assert.doesNotMatch(text, /secrets\.|vars\.|workflow.*run.*--repo|notify|GUESTBOOK_(?:BACKEND|FRONTEND|CONSUMER)/i);
});
