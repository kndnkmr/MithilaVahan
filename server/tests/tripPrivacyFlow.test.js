// availableTrips and acceptTrip with stand-in models: what a driver sees, and the 15-minute hold.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const stub = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };

const now = Date.now();
const mkTrip = (id, over = {}) => ({
  _id: id, status: 'requested', city: 'Darbhanga', vehicleType: 'car', createdAt: new Date(now - 60000),
  rider: { _id: 'r1', name: 'Ravi Kumar', phone: '+919800000000' }, vehicle: null, shareToken: 'tok', ...over,
});
let trips = []; let lastFilter; let claimed = 0; let askedTrip = null; let myTypes = ['car'];
stub('../models/Trip', {
  find: (f) => { lastFilter = f; return { populate: () => ({ sort: () => ({ limit: async () => trips }) }) }; },
  findById: () => ({ populate: async () => askedTrip }),
  findOneAndUpdate: () => ({ populate: async () => { claimed += 1; return mkTrip('t9', { status: 'accepted', rider: { _id: 'r1', name: 'Ravi' } }); } }),
});
stub('../models/Vehicle', { distinct: async () => myTypes, findById: async (id) => ({ _id: id, owner: 'drv' }) });
const c = require(path.resolve(__dirname, '../controllers/tripController'));
const res = () => { const r = { code: 200 }; r.status = (n) => { r.code = n; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
const driver = { _id: 'drv', driverStatus: 'approved', isOnline: true, city: 'Darbhanga', name: 'Driver' };

test('drivers see requests with the rider\'s first name only', async () => {
  trips = [mkTrip('t1')];
  const r = res(); await c.availableTrips({ user: driver }, r);
  assert.equal(r.body.trips.length, 1);
  assert.deepEqual(r.body.trips[0].rider, { _id: 'r1', name: 'Ravi' });
  assert.equal('shareToken' in r.body.trips[0], false);
});

test('only vehicle types the driver can serve are asked for', async () => {
  trips = []; myTypes = ['auto'];
  await c.availableTrips({ user: driver }, res());
  assert.deepEqual(lastFilter.vehicleType, { $in: ['auto'] });
  myTypes = [];
  await c.availableTrips({ user: driver }, res());
  assert.equal('vehicleType' in lastFilter, false); // no approved vehicle yet: show all
  myTypes = ['car'];
});

test('a request held for another vehicle\'s owner is hidden, and shown to that owner', async () => {
  trips = [mkTrip('held', { vehicle: { _id: 'v1', owner: 'someone-else' } }), mkTrip('mine', { vehicle: { _id: 'v2', owner: 'drv' } })];
  const r = res(); await c.availableTrips({ user: driver }, r);
  assert.deepEqual(r.body.trips.map((t) => t._id), ['mine']);
});

test('accepting a held request is refused with a clear message; an open one goes through', async () => {
  claimed = 0;
  askedTrip = mkTrip('held', { vehicle: { _id: 'v1', owner: 'someone-else' } });
  let r = res(); await c.acceptTrip({ params: { id: 'held' }, body: {}, user: driver }, r);
  assert.equal(r.code, 409); assert.match(r.body.message, /another driver's vehicle/); assert.equal(claimed, 0);
  askedTrip = mkTrip('open');
  r = res(); await c.acceptTrip({ params: { id: 'open' }, body: {}, user: driver }, r);
  assert.equal(r.code, 200); assert.equal(claimed, 1);
  askedTrip = mkTrip('mine', { vehicle: { _id: 'v2', owner: 'drv' } });
  r = res(); await c.acceptTrip({ params: { id: 'mine' }, body: {}, user: driver }, r);
  assert.equal(r.code, 200); assert.equal(claimed, 2);
});
