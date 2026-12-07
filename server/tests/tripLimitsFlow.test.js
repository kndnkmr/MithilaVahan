// requestTrip refuses a flood before creating anything (stand-in models, no database).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const stub = (rel, exports) => { const p = require.resolve(rel); require.cache[p] = { id: p, filename: p, loaded: true, exports }; };

let counts = [0, 0]; let created = 0; let call = 0;
stub('../models/Trip', {
  countDocuments: async () => counts[call++ % 2],
  create: async () => { created += 1; throw new Error('stop here'); },
});
stub('../models/Vehicle', { findById: async () => null });
const c = require(path.resolve(__dirname, '../controllers/tripController'));
const res = () => { const r = { code: 200 }; r.status = (n) => { r.code = n; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
const body = { city: 'Darbhanga', vehicleType: 'car', mode: 'trip', pickup: { address: 'Station' } };

test('three requests already waiting: refused with 429 and nothing is created', async () => {
  counts = [3, 3]; call = 0; created = 0;
  const r = res(); await c.requestTrip({ body, user: { _id: 'u1' } }, r);
  assert.equal(r.code, 429); assert.match(r.body.message, /waiting for a driver/); assert.equal(created, 0);
});

test('ten requests in a day: refused', async () => {
  counts = [0, 10]; call = 0; created = 0;
  const r = res(); await c.requestTrip({ body, user: { _id: 'u1' } }, r);
  assert.equal(r.code, 429); assert.match(r.body.message, /many requests today/); assert.equal(created, 0);
});

test('a normal rider gets past the limits (and reaches the create step)', async () => {
  counts = [1, 2]; call = 0; created = 0;
  const r = res(); await c.requestTrip({ body, user: { _id: 'u1' } }, r);
  assert.equal(created, 1); assert.equal(r.code, 500); // our stub then throws on purpose
});
