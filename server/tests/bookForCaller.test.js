// Admin "book for caller" tested with stubbed User and booking function: no database needed.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');

const stub = (rel, exports) => { const id = require.resolve(path.join('..', rel)); require.cache[id] = { id, filename: id, loaded: true, exports }; };
const calls = { created: [], booked: [], pushed: [] };
let existing = null;

stub('utils/push.js', { sendPushToUser: (u) => calls.pushed.push(String(u)) });
stub('controllers/tripController.js', {
  requestTrip: (req, res) => {
    calls.booked.push(req);
    if (!req.body.pickup || !req.body.pickup.address) return res.status(400).json({ message: 'City, vehicle type, and pickup address are required' });
    return res.status(201).json({ trip: { _id: 'trip1' } });
  },
});
const User = require('../models/User');
User.findOne = async () => existing;
User.exists = async () => false;
User.deleteOne = async (q) => { calls.deleted = (calls.deleted || []).concat(String(q._id)); };
User.create = async (doc) => { calls.created.push(doc); return { _id: 'u-new', name: doc.name, phone: doc.phone, role: 'rider' }; };
const Trip = require('../models/Trip');
Trip.updateOne = async () => ({});
const { bookForCaller } = require('../controllers/adminController');

const res = () => { const r = { code: 200 }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };
const good = { city: 'Darbhanga', vehicleType: 'car', pickup: { address: 'Tower Chowk' } };
const reset = () => { calls.created = []; calls.booked = []; calls.pushed = []; };

test('rejects a missing or invalid phone number', async () => {
  for (const phone of [undefined, '123', 'abcdefghij']) {
    const r = res(); await bookForCaller({ body: { ...good, phone } }, r);
    assert.strictEqual(r.code, 400, String(phone));
  }
});
test('a new caller needs a name; with one, an account and temp password are created', async () => {
  reset(); existing = null;
  let r = res(); await bookForCaller({ body: { ...good, phone: '9876543210' } }, r);
  assert.strictEqual(r.code, 400);
  assert.strictEqual(calls.created.length, 0);
  r = res(); await bookForCaller({ body: { ...good, phone: '9876543210', name: 'Sunita Devi' } }, r);
  assert.strictEqual(r.code, 201);
  assert.strictEqual(r.body.newAccount, true);
  assert.match(r.body.tempPassword, /^[A-Za-z0-9]{8}$/);
  assert.strictEqual(calls.created[0].role, 'rider');
  assert.strictEqual(calls.booked.length, 1);
});
test('an existing rider is reused and told by push; no password is issued', async () => {
  reset(); existing = { _id: 'r1', name: 'Saket', phone: '+919852646264', role: 'rider' };
  const r = res(); await bookForCaller({ body: { ...good, phone: '9852646264' } }, r);
  assert.strictEqual(r.code, 201);
  assert.strictEqual(r.body.newAccount, false);
  assert.strictEqual(r.body.tempPassword, null);
  assert.strictEqual(calls.created.length, 0);
  assert.deepStrictEqual(calls.pushed, ['r1']);
});
test('a driver, deleted or suspended account cannot be booked for', async () => {
  for (const acct of [{ role: 'driver' }, { role: 'admin' }, { role: 'rider', isDeleted: true }, { role: 'rider', isSuspended: true }]) {
    reset(); existing = { _id: 'x', name: 'N', phone: '+919852646264', ...acct };
    const r = res(); await bookForCaller({ body: { ...good, phone: '9852646264' } }, r);
    assert.strictEqual(r.code, 400, JSON.stringify(acct));
    assert.strictEqual(calls.booked.length, 0);
  }
});
test('a booking the normal rules refuse (no pickup) is passed back, and still no trip is made', async () => {
  reset(); existing = { _id: 'r1', name: 'S', phone: '+919852646264', role: 'rider' };
  const r = res(); await bookForCaller({ body: { city: 'Darbhanga', vehicleType: 'car', phone: '9852646264' } }, r);
  assert.strictEqual(r.code, 400);
});

test('a failed booking for a brand-new caller removes the account it just created', async () => {
  reset(); existing = null; calls.deleted = [];
  const r = res(); await bookForCaller({ body: { city: 'Darbhanga', vehicleType: 'car', phone: '9876543210', name: 'New Person' } }, r);
  assert.strictEqual(r.code, 400);
  assert.deepStrictEqual(calls.deleted, ['u-new']);
});
