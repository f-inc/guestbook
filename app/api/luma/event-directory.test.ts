import test from 'node:test';
import assert from 'node:assert/strict';
import { eventDirectoryPage } from '../events/directory/pagination';
test('directory pagination preserves legacy reads and rejects unbounded or ambiguous pages', () => {
  assert.equal(eventDirectoryPage(new URLSearchParams()), null);
  assert.deepEqual(eventDirectoryPage(new URLSearchParams('offset=50')), { limit: 50, offset: 50 });
  assert.deepEqual(eventDirectoryPage(new URLSearchParams('limit=100&offset=100000')), { limit: 100, offset: 100000 });
  for (const value of ['limit=0', 'limit=101', 'offset=-1', 'offset=100001', 'limit=2&limit=3', 'limit=2&other=1', 'offset=1.5']) assert.throws(() => eventDirectoryPage(new URLSearchParams(value)));
});
