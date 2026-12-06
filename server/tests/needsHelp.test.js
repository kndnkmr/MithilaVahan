const test = require('node:test');
const assert = require('node:assert');
const { findNeedsHelp } = require('../utils/needsHelp');

const NOW = Date.UTC(2025, 0, 1, 12, 0, 0);
const ago = (min) => new Date(NOW - min * 60000);
const keys = (t) => findNeedsHelp([t], NOW).flatMap((x) => x.rules.map((r) => r.key));

test('fresh request is fine, old one has no driver', () => {
  assert.deepStrictEqual(keys({ status: 'requested', createdAt: ago(3), scheduledAt: ago(3) }), []);
  assert.deepStrictEqual(keys({ status: 'requested', createdAt: ago(30), scheduledAt: ago(30) }), ['no_driver']);
});
test('far-future scheduled request is not stuck', () => {
  assert.deepStrictEqual(keys({ status: 'requested', createdAt: ago(600), scheduledAt: new Date(NOW + 24 * 3600000) }), []);
});
test('accepted but pickup time long past', () => {
  assert.deepStrictEqual(keys({ status: 'accepted', acceptedAt: ago(120), scheduledAt: ago(90) }), ['not_started']);
  assert.deepStrictEqual(keys({ status: 'accepted', acceptedAt: ago(10), scheduledAt: new Date(NOW + 3600000) }), []);
});
test('SOS is critical and sorts first; acknowledged rules are hidden', () => {
  const sos = { status: 'started', startedAt: ago(20), sosRaisedAt: ago(2) };
  const slow = { status: 'requested', createdAt: ago(60), scheduledAt: ago(60) };
  const res = findNeedsHelp([slow, sos], NOW);
  assert.strictEqual(res[0].severity, 'critical');
  assert.deepStrictEqual(keys({ ...sos, helpAck: [{ rule: 'sos' }] }), []);
});
test('long running and unconfirmed payment', () => {
  assert.deepStrictEqual(keys({ status: 'started', startedAt: ago(13 * 60) }), ['long_running']);
  assert.deepStrictEqual(keys({ status: 'completed', paymentStatus: 'claimed', updatedAt: ago(30 * 60) }), ['payment_unconfirmed']);
  assert.deepStrictEqual(keys({ status: 'completed', paymentStatus: 'paid', updatedAt: ago(30 * 60) }), []);
});

test('announcement links: only in-site paths or https', () => {
  const { cleanLink } = require('../controllers/announcementController');
  assert.strictEqual(cleanLink('/fares'), '/fares');
  assert.strictEqual(cleanLink('https://mithilavahan.in/x'), 'https://mithilavahan.in/x');
  assert.strictEqual(cleanLink('javascript:alert(1)'), null);
  assert.strictEqual(cleanLink('//evil.com'), null);
  assert.strictEqual(cleanLink('http://insecure.com'), null);
  assert.strictEqual(cleanLink(''), '');
});

test('tokens issued before a password change are stale', () => {
  const { tokenIsStale } = require('../middleware/auth');
  const changed = new Date('2025-01-01T10:00:00Z');
  const iat = (iso) => Math.floor(new Date(iso).getTime() / 1000);
  assert.strictEqual(tokenIsStale({ iat: iat('2025-01-01T09:00:00Z') }, { passwordChangedAt: changed }), true);
  assert.strictEqual(tokenIsStale({ iat: iat('2025-01-01T10:30:00Z') }, { passwordChangedAt: changed }), false);
  assert.strictEqual(tokenIsStale({ iat: 1 }, { passwordChangedAt: null }), false);
});
