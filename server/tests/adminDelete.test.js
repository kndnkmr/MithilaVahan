const test = require('node:test');
const assert = require('node:assert');
const { canDeleteTrip, partitionTrips } = require('../utils/adminDelete');

test('trips with a driver on the road cannot be deleted; all others can', () => {
  for (const status of ['requested', 'cancelled', 'completed']) assert.strictEqual(canDeleteTrip({ status }), true, status);
  for (const status of ['accepted', 'started']) assert.strictEqual(canDeleteTrip({ status }), false, status);
  assert.strictEqual(canDeleteTrip(null), false);
});
test('a mixed selection is split into deletable and blocked ids', () => {
  const r = partitionTrips([{ _id: 'a', status: 'cancelled' }, { _id: 'b', status: 'started' }, { _id: 'c', status: 'requested' }, { _id: 'd', status: 'accepted' }]);
  assert.deepStrictEqual(r.ok, ['a', 'c']);
  assert.deepStrictEqual(r.blocked, ['b', 'd']);
});
