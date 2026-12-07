const test = require('node:test');
const assert = require('node:assert/strict');
const { tripLine, pickRecipients, adminAlert, ownerPush, driverPush, MAX_DRIVER_PUSHES } = require('../utils/tripAlerts');

const trip = { mode: 'outstation', vehicleType: 'car', city: 'Darbhanga', destination: 'Patna', pickup: { address: 'Laheriasarai, Darbhanga' }, scheduledAt: '2026-06-10T04:00:00Z' };

test('the trip line names the kind of trip, vehicle, pickup and destination', () => {
  assert.equal(tripLine(trip), 'Outstation, car: Laheriasarai, Darbhanga → Patna');
  assert.equal(tripLine({ mode: 'trip', vehicleType: 'auto', pickup: { address: 'Station' }, drop: { address: 'Bazar' } }), 'City ride, auto: Station → Bazar');
  assert.equal(tripLine({ mode: 'hire', vehicleType: 'car', pickup: { address: 'Home' } }), 'Full-day hire, car: Home');
});

test('recipients: the vehicle owner is never also a driver, nearest-pinged drivers are skipped, list is capped', () => {
  const r = pickRecipients({ ownerId: 'o1', nearestIds: ['n1'], matchingIds: ['o1', 'n1', 'a', 'b', 'a'] });
  assert.deepEqual(r, { owner: 'o1', drivers: ['a', 'b'] });
  const many = Array.from({ length: 40 }, (_, i) => `d${i}`);
  assert.equal(pickRecipients({ matchingIds: many }).drivers.length, MAX_DRIVER_PUSHES);
  assert.deepEqual(pickRecipients({}), { owner: null, drivers: [] });
});

test('admin alert carries who, what and where, and escapes the rider\'s text', () => {
  const a = adminAlert({ ...trip, pickup: { address: '<script>x</script>' } }, { name: 'Ravi <b>', phone: '+919800000000' }, null);
  assert.match(a.subject, /new booking request, Outstation \(car\)/);
  assert.ok(!a.html.includes('<script>') && !a.html.includes('Ravi <b>'));
  assert.match(a.html, /any available/);
  assert.match(a.push.body, /^Ravi/);
  const withCar = adminAlert(trip, { name: 'Ravi', phone: '+919800000000' }, { model: 'Ertiga', type: 'car' });
  assert.match(withCar.html, /Ertiga/);
});

test('owner and driver pushes open the driver dashboard', () => {
  assert.match(ownerPush(trip, { model: 'Ertiga' }).title, /your Ertiga/);
  assert.equal(ownerPush(trip, { model: 'Ertiga' }).url, '/driver');
  assert.equal(driverPush(trip).url, '/driver');
  assert.match(driverPush(trip).body, /Patna/);
});
