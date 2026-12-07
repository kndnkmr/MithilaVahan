// Admin extras controller with stand-in models (no database).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const stub = (rel, exports) => {
  const p = require.resolve(rel);
  require.cache[p] = { id: p, filename: p, loaded: true, exports };
};
const updates = [];
let userDoc; let vehicleDoc; let clash = false;
stub('../models/DailyCount', { updateOne: async (...a) => { updates.push(a); } });
stub('../models/Trip', {});
stub('../models/User', { findById: (id) => {
  const q = { select: () => ({ lean: async () => ({ ...userDoc, password: undefined }) }), then: (ok) => ok(userDoc) };
  return q;
} });
stub('../models/Vehicle', {
  findById: async () => vehicleDoc,
  exists: async () => clash,
  findOne: () => ({ select: () => ({ lean: async () => (clash ? { _id: 'other', model: 'X' } : null) }) }),
});
const c = require(path.resolve(__dirname, '../controllers/adminExtrasController'));
const res = () => { const r = { code: 200 }; r.status = (n) => { r.code = n; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; return r; };

test('events: a known name is counted, unknown names and junk are ignored', async () => {
  updates.length = 0;
  let r = res(); await c.recordEvent({ body: { name: 'find_view' } }, r);
  assert.equal(r.code, 204); assert.equal(updates.length, 1);
  assert.deepEqual(updates[0][1], { $inc: { count: 1 } });
  r = res(); await c.recordEvent({ body: { name: 'drop table' } }, r);
  await c.recordEvent({ body: { name: { $gt: '' } } }, res());
  await c.recordEvent({ body: undefined }, res());
  assert.equal(updates.length, 1);
});

test('edit vehicle: saves valid edits, refuses a registration used by another vehicle', async () => {
  vehicleDoc = { _id: 'v1', type: 'car', registrationNumber: 'BR01AA1111', photos: [], saved: false,
    async save() { this.saved = true; }, async populate() { return this; } };
  let r = res(); await c.editVehicle({ params: { id: 'v1' }, body: { perKmRate: 13, category: 'suv' } }, r);
  assert.equal(r.code, 200); assert.equal(vehicleDoc.perKmRate, 13); assert.equal(vehicleDoc.category, 'suv'); assert.equal(vehicleDoc.saved, true);
  clash = true; vehicleDoc.saved = false;
  r = res(); await c.editVehicle({ params: { id: 'v1' }, body: { registrationNumber: 'br01bb2222' } }, r);
  assert.equal(r.code, 400); assert.match(r.body.message, /registration/); assert.equal(vehicleDoc.saved, false);
  clash = false;
  r = res(); await c.editVehicle({ params: { id: 'v1' }, body: { perKmRate: -5 } }, r);
  assert.equal(r.code, 400);
});

test('edit profile: another admin cannot be edited, bad input is refused', async () => {
  userDoc = { _id: 'a2', role: 'admin', async save() {} };
  let r = res(); await c.editProfile({ params: { id: 'a2' }, user: { _id: 'a1' }, body: { name: 'Zed Zed' } }, r);
  assert.equal(r.code, 403);
  userDoc = { _id: 'd1', role: 'driver', async save() { this.saved = true; } };
  r = res(); await c.editProfile({ params: { id: 'd1' }, user: { _id: 'a1' }, body: { whatsappNumber: '123' } }, r);
  assert.equal(r.code, 400);
  r = res(); await c.editProfile({ params: { id: 'd1' }, user: { _id: 'a1' }, body: { name: 'Ravi Kumar', phone: '+911', role: 'admin' } }, r);
  assert.equal(r.code, 200); assert.equal(userDoc.name, 'Ravi Kumar'); assert.equal(userDoc.role, 'driver'); assert.equal(userDoc.phone, undefined);
});
