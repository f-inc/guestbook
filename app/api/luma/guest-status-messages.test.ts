import test from 'node:test';
import assert from 'node:assert/strict';
import { guestStatusDefaultMessage } from '../../guest-status-messages';
test('status message defaults apply only when all selected events are Open Campus', () => {
  assert.ok(guestStatusDefaultMessage('going', [{ title: 'Open Campus' }]).includes('event page'));
  assert.equal(guestStatusDefaultMessage('going', [{ title: 'Open Campus' }, { title: 'Example workshop' }]), '');
  assert.equal(guestStatusDefaultMessage('declined', [{ title: 'Example workshop' }]), '');
  assert.equal(guestStatusDefaultMessage('declined', []), '');
  assert.equal(guestStatusDefaultMessage('waitlisted', [{ title: 'Open Campus' }]), '');
});
