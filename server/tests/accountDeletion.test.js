const test = require('node:test');
const assert = require('node:assert');
const { anonymizePatch, isPurgeDue, RETENTION_DAYS, BLOCKING_TRIP_STATUSES, DELETED_NAME } = require('../utils/accountDeletion');

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 5, 1);

test('retention is 90 days and is due only after the window', () => {
  assert.strictEqual(RETENTION_DAYS, 90);
  const deleted = (days) => ({ isDeleted: true, deletedAt: new Date(NOW - days * DAY) });
  assert.strictEqual(isPurgeDue(deleted(89), NOW), false);
  assert.strictEqual(isPurgeDue(deleted(90), NOW), true);
  assert.strictEqual(isPurgeDue(deleted(400), NOW), true);
});
test('accounts that are not deleted, or already anonymized, are never purged again', () => {
  assert.strictEqual(isPurgeDue({ isDeleted: false, deletedAt: new Date(NOW - 200 * DAY) }, NOW), false);
  assert.strictEqual(isPurgeDue({ isDeleted: true, deletedAt: new Date(NOW - 200 * DAY), anonymizedAt: new Date() }, NOW), false);
  assert.strictEqual(isPurgeDue({ isDeleted: true }, NOW), false);
  assert.strictEqual(isPurgeDue(null, NOW), false);
});
test('anonymizing clears every personal field and keeps a unique phone placeholder', () => {
  const { set, unset } = anonymizePatch('507f1f77bcf86cd799439011');
  assert.strictEqual(set.name, DELETED_NAME);
  assert.strictEqual(set.phone, 'deleted-507f1f77bcf86cd799439011');
  for (const k of ['whatsappNumber', 'upiId', 'upiNumber', 'qrImage', 'documents.drivingLicense', 'documents.rcBook', 'documents.insurance', 'emergencyContactName', 'emergencyContactPhone']) {
    assert.strictEqual(set[k], '', k);
  }
  for (const k of ['email', 'referralCode', 'resetPasswordToken']) assert.ok(k in unset, k);
  assert.ok(set.anonymizedAt instanceof Date);
});
test('two different accounts never get the same placeholder phone', () => {
  assert.notStrictEqual(anonymizePatch('a1').set.phone, anonymizePatch('b2').set.phone);
});
test('a trip in progress blocks deletion', () => {
  assert.deepStrictEqual(BLOCKING_TRIP_STATUSES.sort(), ['accepted', 'requested', 'started']);
});
