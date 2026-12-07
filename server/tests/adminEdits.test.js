const test = require('node:test');
const assert = require('node:assert/strict');
const { pickVehicleEdits, pickProfileEdits } = require('../utils/adminEdits');

const car = { type: 'car', photos: ['a.jpg', 'b.jpg', 'c.jpg'] };

test('vehicle: keeps valid fields and ignores unknown ones', () => {
  const r = pickVehicleEdits({ model: ' Swift Dzire ', perKmRate: '12', capacity: 5, isLuxury: 1, owner: 'x', approvalStatus: 'approved' }, car);
  assert.deepEqual(r.updates, { model: 'Swift Dzire', perKmRate: 12, capacity: 5, isLuxury: true });
});

test('vehicle: rejects silly numbers and empty names', () => {
  assert.match(pickVehicleEdits({ perKmRate: -1 }, car).error, /per-km/);
  assert.match(pickVehicleEdits({ perKmRate: 5000 }, car).error, /per-km/);
  assert.match(pickVehicleEdits({ capacity: 0 }, car).error, /seats/);
  assert.match(pickVehicleEdits({ model: ' ' }, car).error, /model/);
  assert.match(pickVehicleEdits({ perDayRate: 'abc' }, car).error, /per-day/);
});

test('vehicle: registration is upper-cased; class applies to cars only', () => {
  assert.equal(pickVehicleEdits({ registrationNumber: 'br06 ab 1234' }, car).updates.registrationNumber, 'BR06 AB 1234');
  assert.deepEqual(pickVehicleEdits({ category: 'suv', features: ['ac', 'zzz'] }, car).updates, { category: 'suv', features: ['ac'] });
  assert.equal(pickVehicleEdits({ category: 'suv' }, { type: 'auto', photos: [] }).updates.category, '');
});

test('vehicle: photos can be removed or reordered but not replaced', () => {
  assert.deepEqual(pickVehicleEdits({ photos: ['c.jpg', 'a.jpg'] }, car).updates.photos, ['c.jpg', 'a.jpg']);
  assert.deepEqual(pickVehicleEdits({ photos: ['a.jpg', 'http://evil/x.jpg'] }, car).updates.photos, ['a.jpg']);
  assert.match(pickVehicleEdits({ photos: 'a.jpg' }, car).error, /photos/);
});

test('profile: normalises phone numbers and checks the UPI id', () => {
  const r = pickProfileEdits({ name: ' Ravi Kumar ', city: 'Darbhanga', whatsappNumber: '098765 43210', upiNumber: '9876543210', upiId: 'ravi.k@okaxis' });
  assert.deepEqual(r.updates, { name: 'Ravi Kumar', city: 'Darbhanga', whatsappNumber: '+919876543210', upiNumber: '9876543210', upiId: 'ravi.k@okaxis' });
  assert.match(pickProfileEdits({ whatsappNumber: '12345' }).error, /WhatsApp/);
  assert.match(pickProfileEdits({ upiId: 'not a upi' }).error, /UPI ID/);
});

test('profile: can clear optional fields, cannot change phone, role or status', () => {
  assert.deepEqual(pickProfileEdits({ whatsappNumber: '', upiId: '', upiNumber: '' }).updates, { whatsappNumber: '', upiId: '', upiNumber: '' });
  assert.deepEqual(pickProfileEdits({ phone: '+911111111111', role: 'admin', driverStatus: 'approved', password: 'x' }).updates, {});
});
