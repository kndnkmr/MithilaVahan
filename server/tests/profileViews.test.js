const test = require('node:test');
const assert = require('node:assert/strict');
const { monthKey, monthStart, bumpViews, viewsThisMonth, shouldCountView, THROTTLE_MS } = require('../utils/profileViews');

test('month is decided in India time', () => {
  assert.equal(monthKey(new Date('2026-05-31T19:00:00Z')), '2026-06'); // 00:30 IST on 1 June
  assert.equal(monthKey(new Date('2026-05-31T17:00:00Z')), '2026-05');
  assert.equal(monthStart(new Date('2026-06-10T00:00:00Z')).toISOString(), '2026-05-31T18:30:00.000Z');
});

test('bumpViews counts, and restarts the monthly count in a new month', () => {
  const may = new Date('2026-05-10T10:00:00Z');
  let v = bumpViews(undefined, may);
  assert.deepEqual(v, { month: '2026-05', count: 1, total: 1 });
  v = bumpViews(v, may);
  assert.deepEqual(v, { month: '2026-05', count: 2, total: 2 });
  v = bumpViews(v, new Date('2026-06-02T10:00:00Z'));
  assert.deepEqual(v, { month: '2026-06', count: 1, total: 3 });
});

test('viewsThisMonth hides last month\'s count', () => {
  const stored = { month: '2026-05', count: 7, total: 20 };
  assert.deepEqual(viewsThisMonth(stored, new Date('2026-05-20T00:00:00Z')), { month: 7, total: 20 });
  assert.deepEqual(viewsThisMonth(stored, new Date('2026-06-20T00:00:00Z')), { month: 0, total: 20 });
  assert.deepEqual(viewsThisMonth(undefined), { month: 0, total: 0 });
});

test('the same visitor is counted once per 30 minutes', () => {
  const seen = new Map();
  const t = 1_000_000;
  assert.equal(shouldCountView(seen, 'ip1', 'd1', t), true);
  assert.equal(shouldCountView(seen, 'ip1', 'd1', t + 1000), false);
  assert.equal(shouldCountView(seen, 'ip2', 'd1', t + 1000), true);
  assert.equal(shouldCountView(seen, 'ip1', 'd2', t + 1000), true);
  assert.equal(shouldCountView(seen, 'ip1', 'd1', t + THROTTLE_MS + 1), true);
});
