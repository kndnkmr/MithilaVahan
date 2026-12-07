// End to end against a real (in-memory) MongoDB and the real Express app:
// sign up, approve, list a car, browse, book, hold for the owner, accept, run the trip, rate, and the limits.
// No email, push or socket goes out: those keys are blanked before the app loads.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

for (const k of ['RESEND_API_KEY', 'ADMIN_EMAIL', 'ADMIN_NOTIFY_EMAIL', 'VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'CLOUDINARY_URL', 'BACKUP_KEY', 'MONGODB_URI']) process.env[k] = '';
process.env.JWT_SECRET = 'e2e-secret';
process.env.NODE_ENV = 'test';

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');

let mongo; let server; let base;
const log = console.log; // keep test output readable
test.before(async () => {
  console.log = () => {};
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  const app = require('../server');
  server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(async () => {
  console.log = log;
  await new Promise((r) => server.close(r));
  await mongoose.disconnect();
  await mongo.stop();
});

async function api(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
const register = async (name, phone, role) => {
  const r = await api('POST', '/auth/register', { body: { name, phone, password: 'secret123', role, city: 'Darbhanga' } });
  assert.equal(r.status, 201, JSON.stringify(r.body));
  return { token: r.body.token, id: r.body.user.id || r.body.user._id };
};

test('the whole booking journey works on a real database', async () => {
  const User = require('../models/User');
  const Trip = require('../models/Trip');

  // People
  const rider = await register('Sita Devi', '9811111111', 'rider');
  const owner = await register('Ravi Kumar', '9822222222', 'driver');
  const other = await register('Mohan Lal', '9833333333', 'driver');
  await User.create({ name: 'Admin', phone: '+919844444444', password: 'secret123', role: 'admin' });
  const adminLogin = await api('POST', '/auth/login', { body: { phone: '9844444444', password: 'secret123' } });
  assert.equal(adminLogin.status, 200);
  const admin = adminLogin.body.token;

  // Owner lists an Ertiga; it is not public until approved
  const added = await api('POST', '/vehicles', { token: owner.token, body: { type: 'car', model: 'Maruti Ertiga', registrationNumber: 'BR07 AB 1234', capacity: 7, city: 'Darbhanga', perKmRate: 13 } });
  assert.equal(added.status, 201);
  const vehicleId = added.body.vehicle._id;
  assert.equal((await api('GET', '/vehicles')).body.vehicles.length, 0);

  // Admin approves the drivers and the vehicle
  for (const d of [owner, other]) assert.equal((await api('PUT', `/admin/drivers/${d.id}/status`, { token: admin, body: { status: 'approved' } })).status, 200);
  assert.equal((await api('PUT', `/admin/vehicles/${vehicleId}/status`, { token: admin, body: { status: 'approved' } })).status, 200);
  await api('POST', '/vehicles', { token: other.token, body: { type: 'car', model: 'Swift Dzire', registrationNumber: 'BR07 CD 5678', capacity: 4, city: 'Darbhanga' } })
    .then((r) => api('PUT', `/admin/vehicles/${r.body.vehicle._id}/status`, { token: admin, body: { status: 'approved' } }));

  // A guest browses: the car shows with its guessed class and a price for the trip, without the owner's phone
  const list = await api('GET', '/vehicles?type=car&mode=outstation&km=140&sort=price');
  const ertiga = list.body.vehicles.find((v) => v._id === vehicleId);
  assert.equal(ertiga.category, 'muv');
  assert.deepEqual(ertiga.estimate, { low: 1640, high: 2000, own: true }); // 13/km x 140 = 1820, +-10%
  assert.equal(ertiga.owner.phone, undefined);
  assert.equal(ertiga.owner.whatsappNumber, undefined);

  // Both drivers go online
  for (const d of [owner, other]) assert.equal((await api('PUT', '/drivers/online', { token: d.token, body: { isOnline: true } })).status, 200);

  // The rider books the Ertiga: it is held for its owner
  const booked = await api('POST', '/trips', { token: rider.token, body: { city: 'Darbhanga', mode: 'outstation', vehicleType: 'car', pickup: { address: 'Laheriasarai' }, destination: 'Patna', distanceKm: 140, vehicleId } });
  assert.equal(booked.status, 201, JSON.stringify(booked.body));
  const tripId = booked.body.trip._id;

  const otherSees = await api('GET', '/trips/available', { token: other.token });
  assert.equal(otherSees.body.trips.some((t) => t._id === tripId), false, 'held request hidden from other drivers');
  const otherAccepts = await api('PUT', `/trips/${tripId}/accept`, { token: other.token, body: {} });
  assert.equal(otherAccepts.status, 409);

  const ownerSees = await api('GET', '/trips/available', { token: owner.token });
  const seen = ownerSees.body.trips.find((t) => t._id === tripId);
  assert.ok(seen, 'owner sees the request');
  assert.deepEqual(Object.keys(seen.rider).sort(), ['_id', 'name']);
  assert.equal(seen.rider.name, 'Sita');
  assert.equal(seen.shareToken, undefined);

  // Owner accepts: now they get the rider's phone, and the rider gets a share link
  const accepted = await api('PUT', `/trips/${tripId}/accept`, { token: owner.token, body: { vehicleId } });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.trip.rider.phone, '+919811111111');
  assert.ok(accepted.body.trip.shareToken);

  // Trip runs and is rated
  assert.equal((await api('PUT', `/trips/${tripId}/status`, { token: owner.token, body: { status: 'completed' } })).status, 400, 'cannot skip started');
  assert.equal((await api('PUT', `/trips/${tripId}/status`, { token: owner.token, body: { status: 'started' } })).status, 200);
  assert.equal((await api('PUT', `/trips/${tripId}/status`, { token: owner.token, body: { status: 'completed', finalFare: 1900 } })).status, 200);
  assert.equal((await api('PUT', `/trips/${tripId}/rate`, { token: rider.token, body: { rating: 5, review: 'Very good driver' } })).status, 200);
  assert.equal((await api('PUT', `/trips/${tripId}/rate`, { token: rider.token, body: { rating: 4 } })).status, 400, 'rate once');

  const done = await Trip.findById(tripId).lean();
  assert.equal(done.status, 'completed'); assert.equal(done.finalFare, 1900); assert.equal(done.rating, 5);
  const ownerNow = await User.findById(owner.id).lean();
  assert.equal(ownerNow.ratingCount, 1);

  // The driver's public profile shows the review; the rider's own trips list it
  const profile = await api('GET', `/drivers/${owner.id}/profile`);
  assert.equal(profile.body.driver.tripsCompleted, 1);
  assert.equal(profile.body.reviews[0].review, 'Very good driver');
  const mine = await api('GET', '/trips/mine', { token: rider.token });
  assert.equal(mine.body.trips[0].status, 'completed');
});

test('an open request reaches every matching driver, without the rider\'s phone', async () => {
  const rider = await register('Gita Kumari', '9855555555', 'rider');
  const r = await api('POST', '/trips', { token: rider.token, body: { city: 'Darbhanga', mode: 'trip', vehicleType: 'car', pickup: { address: 'Tower Chowk' }, drop: { address: 'Station' } } });
  assert.equal(r.status, 201);
  const login = await api('POST', '/auth/login', { body: { phone: '9833333333', password: 'secret123' } });
  const seen = (await api('GET', '/trips/available', { token: login.body.token })).body.trips.find((t) => t._id === r.body.trip._id);
  assert.ok(seen);
  assert.equal(seen.rider.phone, undefined);
});

test('one rider cannot flood drivers with requests', async () => {
  const rider = await register('Spam Test', '9866666666', 'rider');
  const body = { city: 'Darbhanga', mode: 'trip', vehicleType: 'auto', pickup: { address: 'Somewhere' } };
  for (let i = 0; i < 3; i++) assert.equal((await api('POST', '/trips', { token: rider.token, body })).status, 201);
  const fourth = await api('POST', '/trips', { token: rider.token, body });
  assert.equal(fourth.status, 429);
  assert.match(fourth.body.message, /waiting for a driver/);
});

test('admin-only routes refuse riders and guests', async () => {
  const rider = await api('POST', '/auth/login', { body: { phone: '9811111111', password: 'secret123' } });
  assert.equal((await api('GET', '/admin/funnel', { token: rider.body.token })).status, 403);
  assert.equal((await api('GET', '/admin/users/search?q=ravi')).status, 401);
});

test('cancelling: reasons, a driver drop-out reopens the request, no-show waits 15 minutes', async () => {
  const Trip = require('../models/Trip');
  const rider = await register('Rina Jha', '9877777777', 'rider');
  const dLogin = await api('POST', '/auth/login', { body: { phone: '9833333333', password: 'secret123' } }); // Mohan, approved and online
  const driver = dLogin.body.token;
  const book = async () => (await api('POST', '/trips', { token: rider.token, body: { city: 'Darbhanga', mode: 'trip', vehicleType: 'car', pickup: { address: 'Bazar' } } })).body.trip._id;

  // Before anyone accepts: free cancel
  const t1 = await book();
  assert.equal((await api('PUT', `/trips/${t1}/cancel`, { token: rider.token, body: {} })).status, 200);

  // Driver accepts, then drops out: needs a reason, and the request goes back to "requested"
  const t2 = await book();
  assert.equal((await api('PUT', `/trips/${t2}/accept`, { token: driver, body: {} })).status, 200);
  assert.equal((await api('PUT', `/trips/${t2}/cancel`, { token: driver, body: { reason: '' } })).status, 400);
  const drop = await api('PUT', `/trips/${t2}/cancel`, { token: driver, body: { reason: 'Puncture on the way' } });
  assert.equal(drop.status, 200); assert.equal(drop.body.reopened, true);
  const back = await Trip.findById(t2).lean();
  assert.equal(back.status, 'requested'); assert.equal(back.driver, null);
  assert.equal(back.dropouts.length, 1); assert.equal(back.dropouts[0].reason, 'Puncture on the way');

  // Accepted again; no-show is refused right away, allowed after 15 minutes past pickup
  assert.equal((await api('PUT', `/trips/${t2}/accept`, { token: driver, body: {} })).status, 200);
  const early = await api('PUT', `/trips/${t2}/cancel`, { token: driver, body: { reason: 'rider_no_show' } });
  assert.equal(early.status, 400); assert.match(early.body.message, /wait for the rider/);
  await Trip.updateOne({ _id: t2 }, { $set: { scheduledAt: new Date(Date.now() - 20 * 60000), acceptedAt: new Date(Date.now() - 25 * 60000) } });
  const ns = await api('PUT', `/trips/${t2}/cancel`, { token: driver, body: { reason: 'rider_no_show' } });
  assert.equal(ns.status, 200);
  const closed = await Trip.findById(t2).lean();
  assert.equal(closed.status, 'cancelled'); assert.equal(closed.noShow, true); assert.equal(closed.cancelledBy, 'driver');

  // Rider cancelling after accept is a late cancel and needs a reason
  const t3 = await book();
  await api('PUT', `/trips/${t3}/accept`, { token: driver, body: {} });
  assert.equal((await api('PUT', `/trips/${t3}/cancel`, { token: rider.token, body: {} })).status, 400);
  assert.equal((await api('PUT', `/trips/${t3}/cancel`, { token: rider.token, body: { reason: 'Plan changed' } })).status, 200);
  assert.equal((await Trip.findById(t3).lean()).lateCancel, true);
});

test('a registration number can be listed only once, however it is typed', async () => {
  const d = await api('POST', '/auth/login', { body: { phone: '9833333333', password: 'secret123' } });
  const dup = await api('POST', '/vehicles', { token: d.body.token, body: { type: 'car', model: 'Ertiga copy', registrationNumber: 'br07-ab-1234', capacity: 7, city: 'Darbhanga' } });
  assert.equal(dup.status, 400); assert.match(dup.body.message, /already listed/);
  const fresh = await api('POST', '/vehicles', { token: d.body.token, body: { type: 'auto', model: 'Bajaj RE', registrationNumber: 'BR07 ZZ 0001', capacity: 3, city: 'Darbhanga' } });
  assert.equal(fresh.status, 201);
});

test('place suggestions endpoint answers from our list', async () => {
  const r = await api('GET', '/places?q=dmch&city=Darbhanga');
  assert.equal(r.status, 200);
  assert.match(r.body.places[0].label, /DMCH/);
  const towns = await api('GET', '/places?q=sita&kind=town');
  assert.ok(towns.body.places.some((p) => p.name === 'Sitamarhi'));
});

test('the chosen language is saved on the account and comes back on login', async () => {
  const login = await api('POST', '/auth/login', { body: { phone: '9811111111', password: 'secret123' } });
  assert.equal(login.body.user.lang, '');
  assert.equal((await api('PUT', '/auth/language', { token: login.body.token, body: { lang: 'xx' } })).status, 400);
  assert.equal((await api('PUT', '/auth/language', { token: login.body.token, body: { lang: 'hi' } })).status, 200);
  const again = await api('POST', '/auth/login', { body: { phone: '9811111111', password: 'secret123' } });
  assert.equal(again.body.user.lang, 'hi');
  assert.equal((await api('GET', '/auth/me', { token: again.body.token })).body.user.lang, 'hi');
});
