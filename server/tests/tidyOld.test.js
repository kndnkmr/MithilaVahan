const test = require('node:test');
const assert = require('node:assert');
const { tripAction, enquiryAction } = require('../utils/tidyOld');
const { isTestUser, isTestEnquiry } = require('../utils/testData');

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 5, 1);
const ago = (d) => new Date(NOW - d * DAY);

test('a request nobody accepted expires 3 days after its time, not before', () => {
  assert.strictEqual(tripAction({ status: 'requested', scheduledAt: ago(2.9) }, NOW), null);
  assert.strictEqual(tripAction({ status: 'requested', scheduledAt: ago(3) }, NOW), 'expire_request');
  assert.strictEqual(tripAction({ status: 'requested', scheduledAt: ago(89) }, NOW), 'expire_request');
});
test('a request scheduled for the future is never touched', () => {
  assert.strictEqual(tripAction({ status: 'requested', scheduledAt: new Date(NOW + 5 * DAY), createdAt: ago(10) }, NOW), null);
});
test('accepted trips that never started close after 3 days; started ones after 2', () => {
  assert.strictEqual(tripAction({ status: 'accepted', scheduledAt: ago(4) }, NOW), 'close_accepted');
  assert.strictEqual(tripAction({ status: 'accepted', scheduledAt: ago(1) }, NOW), null);
  assert.strictEqual(tripAction({ status: 'started', startedAt: ago(2.5), scheduledAt: ago(3) }, NOW), 'close_started');
  assert.strictEqual(tripAction({ status: 'started', startedAt: ago(1), scheduledAt: ago(3) }, NOW), null);
});
test('finished trips are never changed', () => {
  for (const status of ['completed', 'cancelled']) assert.strictEqual(tripAction({ status, scheduledAt: ago(400) }, NOW), null);
});
test('open enquiries close after 30 days, closed ones are deleted after 90', () => {
  assert.strictEqual(enquiryAction({ status: 'new', createdAt: ago(31) }, NOW), 'close_enquiries');
  assert.strictEqual(enquiryAction({ status: 'contacted', createdAt: ago(10) }, NOW), null);
  assert.strictEqual(enquiryAction({ status: 'closed', createdAt: ago(200), updatedAt: ago(20) }, NOW), null);
  assert.strictEqual(enquiryAction({ status: 'closed', createdAt: ago(200), updatedAt: ago(91) }, NOW), 'purge_enquiries');
});
test('test accounts are recognised, real people and admins are not', () => {
  assert.ok(isTestUser({ role: 'rider', name: 'Test Rider', phone: '+919811111111' }));
  assert.ok(isTestUser({ role: 'driver', name: 'Ravi', phone: '+919700000022' }));
  assert.ok(isTestUser({ role: 'rider', name: 'Delete Test', phone: '+919700000099' }));
  assert.ok(!isTestUser({ role: 'rider', name: 'Saket', phone: '+919852646264' }));
  assert.ok(!isTestUser({ role: 'rider', name: 'Contest Winner', phone: '+919811111111' }), 'whole word only');
  assert.ok(!isTestUser({ role: 'admin', name: 'Test Admin', phone: '+919700000001' }), 'never an admin');
  assert.ok(!isTestUser({ role: 'rider', name: 'Test', phone: '+919811111111', anonymizedAt: new Date() }), 'already anonymized');
});
test('test enquiries are recognised by name', () => {
  assert.ok(isTestEnquiry({ name: 'TEST Alert Check' }));
  assert.ok(!isTestEnquiry({ name: 'Sunita Devi' }));
});

test('the automatic job only handles lapses younger than 14 days', () => {
  const { isRecentLapse } = require('../utils/tidyOld');
  assert.strictEqual(isRecentLapse({ scheduledAt: ago(5) }, NOW), true);
  assert.strictEqual(isRecentLapse({ scheduledAt: ago(14) }, NOW), true);
  assert.strictEqual(isRecentLapse({ scheduledAt: ago(15) }, NOW), false);
  assert.strictEqual(isRecentLapse({ scheduledAt: ago(89) }, NOW), false);
});
