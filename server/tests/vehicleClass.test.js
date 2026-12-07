const test = require('node:test');
const assert = require('node:assert/strict');
const { guessCategory, categoryOf, cleanClass, vehicleEstimate } = require('../utils/vehicleClass');

test('guesses the class from the model name', () => {
  assert.equal(guessCategory('Maruti Swift', 4), 'hatchback');
  assert.equal(guessCategory('Swift Dzire', 4), 'sedan');
  assert.equal(guessCategory('Toyota Innova Crysta', 7), 'muv');
  assert.equal(guessCategory('Mahindra Scorpio', 7), 'suv');
  assert.equal(guessCategory('Mystery car', 7), 'muv');
  assert.equal(guessCategory('Mystery car', 4), '');
  assert.equal(guessCategory('Bajaj RE', 3, 'auto'), '');
});

test('an owner-set class beats the guess', () => {
  assert.equal(categoryOf({ category: 'suv', model: 'Swift', type: 'car' }), 'suv');
  assert.equal(categoryOf({ model: 'Swift', type: 'car' }), 'hatchback');
});

test('cleanClass keeps only known values and drops class for non-cars', () => {
  assert.deepEqual(cleanClass({ category: 'sedan', features: ['ac', 'x', 'ac', 'decorated'] }, 'car'), { category: 'sedan', features: ['ac', 'decorated'] });
  assert.deepEqual(cleanClass({ category: 'bogus' }, 'car'), { category: '' });
  assert.deepEqual(cleanClass({ category: 'sedan' }, 'auto'), { category: '' });
  assert.deepEqual(cleanClass({}, 'car'), {});
});

test('estimate uses the owner rates when set, class rates otherwise', () => {
  const own = vehicleEstimate({ type: 'car', model: 'Dzire', perKmRate: 12, baseFare: 0 }, { mode: 'outstation', km: 100 });
  assert.deepEqual(own, { low: 1080, high: 1320, own: true });
  const guess = vehicleEstimate({ type: 'car', model: 'Swift Dzire' }, { mode: 'outstation', km: 100 });
  assert.equal(guess.own, false);
  assert.deepEqual([guess.low, guess.high], [980, 1320]); // (50 + 11*100) = 1150, minus and plus 15%
});

test('no honest estimate for a luxury car without its own rate, or without a distance', () => {
  assert.equal(vehicleEstimate({ type: 'car', model: 'X', isLuxury: true }, { mode: 'outstation', km: 50 }), null);
  assert.equal(vehicleEstimate({ type: 'car', model: 'Swift' }, { mode: 'outstation', km: 0 }), null);
});
