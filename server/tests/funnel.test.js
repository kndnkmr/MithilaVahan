const test = require('node:test');
const assert = require('node:assert/strict');
const { isEvent, dayKey, sinceDay, dayStart, summarize } = require('../utils/funnel');

test('only known event names are accepted', () => {
  assert.equal(isEvent('find_view'), true);
  assert.equal(isEvent('toString'), false);
  assert.equal(isEvent('__proto__'), false);
  assert.equal(isEvent('hack'), false);
});

test('days are India-time days', () => {
  assert.equal(dayKey(new Date('2026-05-31T19:00:00Z')), '2026-06-01');
  assert.equal(sinceDay(7, new Date('2026-06-10T05:00:00Z')), '2026-06-04');
  assert.equal(sinceDay(1, new Date('2026-06-10T05:00:00Z')), '2026-06-10');
  assert.equal(dayStart('2026-06-10').toISOString(), '2026-06-09T18:30:00.000Z');
});

test('summarize builds steps with the share who moved on', () => {
  const rows = [
    { name: 'find_view', count: 100 }, { name: 'find_view', count: 20 },
    { name: 'find_book', count: 30 }, { name: 'find_request', count: 6 },
    { name: 'book_view', count: 24 }, { name: 'tour_view', count: 5 },
  ];
  const s = summarize(rows, { trips: 6, signups: 4 });
  assert.deepEqual(s.steps.map((x) => [x.key, x.count, x.pctOfPrev]), [
    ['find_view', 120, null], ['picked', 36, 30], ['book_view', 24, 67], ['trips', 6, 25],
  ]);
  assert.equal(s.extras.find((e) => e.label === 'New sign-ups').count, 4);
});

test('empty period gives zeros and no percentages', () => {
  const s = summarize([], {});
  assert.deepEqual(s.steps.map((x) => x.count), [0, 0, 0, 0]);
  assert.ok(s.steps.every((x) => x.pctOfPrev === null));
});
