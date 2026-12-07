const test = require('node:test');
const assert = require('node:assert/strict');
const { RESERVE_MS, forDrivers, isReservedAgainst, reservedMinutesLeft } = require('../utils/tripPrivacy');

const now = Date.parse('2026-06-10T10:00:00Z');
const trip = (over = {}) => ({
  _id: 't1', status: 'requested', shareToken: 'secret', createdAt: new Date(now - 60000).toISOString(),
  rider: { _id: 'r1', name: 'Ravi Kumar Singh', phone: '+919800000000', whatsappNumber: '9800000000' },
  vehicle: { _id: 'v1', owner: 'o1' }, ...over,
});

test('drivers see the rider\'s first name only, and no share link', () => {
  const s = forDrivers(trip());
  assert.deepEqual(s.rider, { _id: 'r1', name: 'Ravi' });
  assert.equal('shareToken' in s, false);
  assert.equal(s._id, 't1');
});

test('works with documents that have toObject, and with a missing rider name', () => {
  const doc = { toObject: () => trip({ rider: { _id: 'r2', name: '  ' } }) };
  assert.equal(forDrivers(doc).rider.name, 'Rider');
});

test('the original trip is not changed', () => {
  const t = trip(); forDrivers(t);
  assert.equal(t.rider.phone, '+919800000000'); assert.equal(t.shareToken, 'secret');
});

test('a request for one vehicle is held for its owner for 15 minutes', () => {
  assert.equal(isReservedAgainst(trip(), 'someone-else', now), true);
  assert.equal(isReservedAgainst(trip(), 'o1', now), false);
  assert.equal(isReservedAgainst(trip({ vehicle: { _id: 'v1', owner: { _id: 'o1' } } }), 'o1', now), false);
  assert.equal(isReservedAgainst(trip({ createdAt: new Date(now - RESERVE_MS - 1).toISOString() }), 'someone-else', now), false);
});

test('a request with no chosen vehicle is open to everyone', () => {
  assert.equal(isReservedAgainst(trip({ vehicle: null }), 'anyone', now), false);
  assert.equal(isReservedAgainst(trip({ vehicle: { _id: 'v1' } }), 'anyone', now), false);
});

test('minutes left are rounded up and never below 1', () => {
  assert.equal(reservedMinutesLeft(trip(), now), 14);
  assert.equal(reservedMinutesLeft(trip({ createdAt: new Date(now - RESERVE_MS + 5000).toISOString() }), now), 1);
});
