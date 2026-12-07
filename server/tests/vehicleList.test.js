// listVehicles with a stand-in Vehicle model (no database): class guessing, filters, price and sort.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

const docs = [
  { _id: 'a', type: 'car', model: 'Swift Dzire', capacity: 4, city: 'Darbhanga', perKmRate: 12, owner: { ratingAvg: 4.0 } },
  { _id: 'b', type: 'car', model: 'Toyota Innova', capacity: 7, city: 'Darbhanga', owner: { ratingAvg: 4.9 } },
  { _id: 'c', type: 'car', model: 'Maruti Swift', capacity: 4, city: 'Darbhanga', category: 'hatchback', features: ['decorated'], owner: { ratingAvg: 3 } },
  { _id: 'd', type: 'car', model: 'BMW', capacity: 4, city: 'Darbhanga', isLuxury: true, owner: {} },
].map((d) => ({ ...d, toObject() { return { ...d }; } }));

let lastFilter;
let populated;
const modelPath = require.resolve('../models/Vehicle');
require.cache[modelPath] = {
  id: modelPath, filename: modelPath, loaded: true,
  exports: Object.assign(
    { find(f) { lastFilter = f; return { populate(_p, fields) { populated = fields; return { sort: async () => docs }; } }; } },
    { VEHICLE_TYPES: ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'] }
  ),
};
const { listVehicles } = require(path.resolve(__dirname, '../controllers/vehicleController'));

const call = async (query) => {
  let body; await listVehicles({ query }, { json: (b) => { body = b; } });
  return body.vehicles;
};

test('fills in the class, and filters by it after guessing', async () => {
  const all = await call({});
  assert.deepEqual(all.map((v) => v.category), ['sedan', 'muv', 'hatchback', '']);
  const muv = await call({ category: 'muv' });
  assert.deepEqual(muv.map((v) => v._id), ['b']);
});

test('passes simple filters to the database query', async () => {
  await call({ city: 'Darbhanga', type: 'car', luxury: 'true', feature: 'decorated', minSeats: '6' });
  assert.deepEqual(lastFilter, { approvalStatus: 'approved', isActive: true, city: 'Darbhanga', type: 'car', isLuxury: true, features: 'decorated', capacity: { $gte: 6 } });
});

test('adds a price for the trip and sorts by it; luxury without a rate has none', async () => {
  const v = await call({ mode: 'outstation', km: '100', sort: 'price' });
  const byId = Object.fromEntries(v.map((x) => [x._id, x]));
  assert.deepEqual(byId.a.estimate, { low: 1080, high: 1320, own: true }); // owner's 12/km
  assert.equal(byId.d.estimate, null);
  assert.equal(v[v.length - 1]._id, 'd'); // no price sorts last
  assert.ok(v[0].estimate.low <= v[1].estimate.low);
});

test('no estimate field when no trip is given', async () => {
  const v = await call({});
  assert.equal('estimate' in v[0], false);
});

test('sorts by rating', async () => {
  const v = await call({ sort: 'rating' });
  assert.equal(v[0]._id, 'b');
});

test('the public list never asks for the owner\'s phone numbers', async () => {
  await call({});
  assert.equal(/phone|whatsapp/i.test(populated), false);
});
