const test = require('node:test');
const assert = require('node:assert');
const { REMINDERS } = require('../utils/tripReminders');
const { pendingAlerts, buildEmail } = require('../utils/helpAlerts');
const { findNeedsHelp } = require('../utils/needsHelp');
const { digestDue, riderDigestEmail, driverEmail } = require('../utils/signupAlerts');

const NOW = Date.UTC(2025, 0, 1, 12, 0, 0);
const min = (m) => new Date(NOW + m * 60000);
const R = (key) => REMINDERS.find((r) => r.key === key);

test('pickup reminders fire only for trips booked ahead, within the hour', () => {
  const ahead = { status: 'accepted', acceptedAt: min(-300), scheduledAt: min(40) };
  assert.ok(R('pickup_rider').test(ahead, NOW) && R('pickup_driver').test(ahead, NOW));
  assert.ok(!R('pickup_rider').test({ ...ahead, scheduledAt: min(120) }, NOW));
  // accepted just now for an immediate trip: the "Driver assigned" push already covered it
  assert.ok(!R('pickup_rider').test({ status: 'accepted', acceptedAt: min(-2), scheduledAt: min(20) }, NOW));
});
test('driver start nudge after 15 minutes past pickup', () => {
  assert.ok(R('driver_start').test({ status: 'accepted', acceptedAt: min(-200), scheduledAt: min(-20) }, NOW));
  assert.ok(!R('driver_start').test({ status: 'accepted', acceptedAt: min(-200), scheduledAt: min(-5) }, NOW));
  assert.ok(!R('driver_start').test({ status: 'started', acceptedAt: min(-200), scheduledAt: min(-20) }, NOW));
});
test('no-driver, payment and rating reminders', () => {
  assert.ok(R('no_driver').test({ status: 'requested', createdAt: min(-15), scheduledAt: min(-15) }, NOW));
  assert.ok(!R('no_driver').test({ status: 'requested', createdAt: min(-15), scheduledAt: min(60 * 24) }, NOW));
  assert.ok(R('payment_confirm').test({ status: 'completed', paymentStatus: 'claimed', updatedAt: min(-200) }, NOW));
  assert.ok(R('rate_request').test({ status: 'completed', completedAt: min(-180) }, NOW));
  assert.ok(!R('rate_request').test({ status: 'completed', completedAt: min(-180), rating: 5 }, NOW));
  assert.ok(!R('rate_request').test({ status: 'completed', completedAt: min(-30) }, NOW));
});
test('driver messages never name the rider', () => {
  const t = { pickup: { address: 'Lalbagh' }, scheduledAt: min(30), rider: { name: 'SECRETNAME' }, finalFare: 500 };
  for (const k of ['pickup_driver', 'driver_start', 'payment_confirm']) {
    const m = R(k).message(t);
    assert.ok(!JSON.stringify(m).includes('SECRETNAME'), k);
  }
});
test('every reminder has a unique key and bilingual text', () => {
  const keys = REMINDERS.map((r) => r.key);
  assert.strictEqual(new Set(keys).size, keys.length);
  for (const r of REMINDERS) assert.ok(/\n/.test(r.message({ pickup: {}, scheduledAt: min(1) }).body), r.key);
});
test('help alerts: each (trip, rule) is emailed once', () => {
  const trip = { status: 'requested', createdAt: min(-30), scheduledAt: min(-30), pickup: { address: 'A' } };
  const items = findNeedsHelp([trip], NOW);
  assert.strictEqual(pendingAlerts(items).length, 1);
  const done = { ...trip, reminded: { help_no_driver: new Date() } };
  assert.strictEqual(pendingAlerts(findNeedsHelp([done], NOW)).length, 0);
  assert.match(buildEmail(pendingAlerts(items)).subject, /1 trip needs help/);
});
test('signup digest runs once per day after 7 PM IST', () => {
  const ist = (h, d = 1) => new Date(Date.UTC(2025, 0, d, h - 5, 30 - 30)); // IST hour h => UTC h-5:30 (approx via minutes below)
  const at = (hIST, day) => new Date(Date.UTC(2025, 0, day, 0, 0) + (hIST * 60 - 330) * 60000);
  assert.strictEqual(digestDue(at(18, 1), null), false);
  assert.strictEqual(digestDue(at(19.5, 1), null), true);
  assert.strictEqual(digestDue(at(20, 1), at(19.5, 1)), false);
  assert.strictEqual(digestDue(at(19.5, 2), at(19.5, 1)), true);
});
test('signup emails escape user input', () => {
  assert.ok(!driverEmail({ name: '<script>x</script>' }).html.includes('<script>'));
  assert.ok(!riderDigestEmail([{ name: '<b>x</b>', phone: '1', createdAt: new Date(), booked: false }]).html.includes('<b>x</b>'));
});

test('marking a reminder does not bump updatedAt (the payment clock depends on it)', () => {
  const src = require('fs').readFileSync(require.resolve('../utils/tripReminders'), 'utf8')
    + require('fs').readFileSync(require.resolve('../utils/helpAlerts'), 'utf8');
  const updates = src.match(/Trip\.updateOne\([^;]*;/g) || [];
  assert.ok(updates.length >= 3);
  for (const u of updates) assert.match(u, /timestamps: false/);
});
