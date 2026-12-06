const test = require('node:test');
const assert = require('node:assert');
const { baseFilter, statusFilter, pageLimit } = require('../utils/tripFilters');

const NOW = Date.UTC(2026, 5, 10, 20, 0, 0); // 11 Jun 2026, 01:30 IST
const DAY = 24 * 60 * 60 * 1000;

test('only known modes, vehicle types and statuses are used', () => {
  assert.deepStrictEqual(baseFilter({ mode: 'outstation', vehicleType: 'bus' }), { mode: 'outstation', vehicleType: 'bus' });
  assert.deepStrictEqual(baseFilter({ mode: 'hacker', vehicleType: { $ne: 'x' } }), {});
  assert.deepStrictEqual(statusFilter({ status: 'requested' }), { status: 'requested' });
  assert.deepStrictEqual(statusFilter({ status: { $ne: 'x' } }), {});
  assert.deepStrictEqual(statusFilter({}), {});
});
test('city is trimmed and must be plain text', () => {
  assert.deepStrictEqual(baseFilter({ city: '  Darbhanga ' }), { city: 'Darbhanga' });
  assert.deepStrictEqual(baseFilter({ city: { $gt: '' } }), {});
  assert.deepStrictEqual(baseFilter({ city: '   ' }), {});
});
test('date ranges: 7 days back, and "today" starts at midnight India time', () => {
  assert.strictEqual(baseFilter({ range: '7d' }, NOW).createdAt.$gte.getTime(), NOW - 7 * DAY);
  const today = baseFilter({ range: 'today' }, NOW).createdAt.$gte.getTime();
  assert.strictEqual(today, Date.UTC(2026, 5, 10, 18, 30, 0)); // 00:00 IST on 11 Jun
  assert.deepStrictEqual(baseFilter({ range: 'forever' }, NOW), {});
});
test('page size defaults to 50 and is clamped between 10 and 200', () => {
  assert.strictEqual(pageLimit({}), 50);
  assert.strictEqual(pageLimit({ limit: '500' }), 200);
  assert.strictEqual(pageLimit({ limit: '3' }), 10);
  assert.strictEqual(pageLimit({ limit: 'abc' }), 50);
});
