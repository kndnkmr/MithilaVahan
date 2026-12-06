// Admin trip desk (assign / candidates) tested with stubbed models: no database needed.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const stub = (rel, exports) => {
  const id = require.resolve(path.join('..', rel));
  require.cache[id] = { id, filename: id, loaded: true, exports };
};
const calls = { push: [], emit: [] };
let db; // per-test fake data

stub('utils/push.js', { sendPushToUser: (u, p) => calls.push.push([String(u), p.title]) });
stub('socket.js', { emitToUser: (u, ev) => calls.emit.push([String(u), ev]), emitNewTripToCity() {} });
stub('utils/dispatch.js', { findNearestDrivers: async () => [] });
stub('utils/fare.js', { estimateFare: () => 0 });
stub('models/Settings.js', {});
const query = (v) => { const q = Promise.resolve(v); q.select = () => q; q.lean = () => q; q.populate = () => q; return q; };
stub('models/User.js', { findById: (id) => query(db.users[id] || null), find: () => query(db.drivers || []) });
stub('models/Vehicle.js', { findById: (id) => query(db.vehicles[id] || null), find: () => query(db.vehicleList || []) });
stub('models/Trip.js', {
  findOne: () => query(db.before),
  findOneAndUpdate: () => query(db.after),
  findById: () => query(db.tripForCandidates),
});
const { adminAssign, adminCandidates } = require('../controllers/tripController');

const res = () => {
  const r = { code: 200 };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
};
const okDriver = { _id: 'd1', role: 'driver', driverStatus: 'approved', isSuspended: false, isDeleted: false, name: 'Ravi' };
const trip = { _id: 't1', rider: { _id: 'r1' }, vehicleType: 'car', scheduledAt: new Date(), pickup: { address: 'Lalbagh' } };
const reset = () => { calls.push = []; calls.emit = []; };

test('assign refuses a driver who is not approved, suspended or deleted', async () => {
  for (const bad of [{ driverStatus: 'pending' }, { isSuspended: true }, { isDeleted: true }, { role: 'rider' }]) {
    db = { users: { d1: { ...okDriver, ...bad } }, vehicles: {} };
    const r = res();
    await adminAssign({ params: { id: 't1' }, body: { driverId: 'd1' } }, r);
    assert.strictEqual(r.code, 400, JSON.stringify(bad));
  }
});
test('assign refuses a vehicle that belongs to someone else or is not approved', async () => {
  db = { users: { d1: okDriver }, vehicles: { v1: { owner: 'other', approvalStatus: 'approved', isActive: true }, v2: { owner: 'd1', approvalStatus: 'pending', isActive: true } } };
  for (const vid of ['v1', 'v2', 'missing']) {
    const r = res();
    await adminAssign({ params: { id: 't1' }, body: { driverId: 'd1', vehicleId: vid } }, r);
    assert.strictEqual(r.code, 400, vid);
  }
});
test('assign returns 409 when the trip already started, completed or was cancelled', async () => {
  db = { users: { d1: okDriver }, vehicles: {}, before: null };
  const r = res();
  await adminAssign({ params: { id: 't1' }, body: { driverId: 'd1' } }, r);
  assert.strictEqual(r.code, 409);
});
test('assign succeeds and tells rider and driver (and the replaced driver)', async () => {
  reset();
  db = { users: { d1: okDriver }, vehicles: {}, before: { status: 'accepted', driver: 'old', shareToken: 'abc' }, after: { ...trip } };
  const r = res();
  await adminAssign({ params: { id: 't1' }, body: { driverId: 'd1' } }, r);
  assert.strictEqual(r.code, 200);
  const pushed = calls.push.map(([u]) => u);
  assert.ok(pushed.includes('r1') && pushed.includes('d1') && pushed.includes('old'), pushed.join());
  assert.ok(calls.emit.some(([u]) => u === 'r1') && calls.emit.some(([u]) => u === 'd1'));
});
test('candidates: matching vehicle type first, then online drivers first', async () => {
  db = {
    tripForCandidates: { city: 'Darbhanga', vehicleType: 'car', status: 'requested' },
    drivers: [
      { _id: 'a', name: 'Offline car', isOnline: false },
      { _id: 'b', name: 'Online bus', isOnline: true },
      { _id: 'c', name: 'Online car', isOnline: true },
    ],
    vehicleList: [
      { owner: 'a', type: 'car' }, { owner: 'b', type: 'bus' }, { owner: 'c', type: 'car' },
    ],
  };
  const r = res();
  await adminCandidates({ params: { id: 't1' } }, r);
  assert.deepStrictEqual(r.body.drivers.map((d) => d._id), ['c', 'a', 'b']);
});
