const test = require('node:test');
const assert = require('node:assert/strict');
const { checkTripLimits, MAX_OPEN, MAX_PER_DAY } = require('../utils/tripLimits');

test('normal use is never blocked', () => {
  assert.equal(checkTripLimits({ waiting: 0, last24h: 0 }), null);
  assert.equal(checkTripLimits({ waiting: MAX_OPEN - 1, last24h: MAX_PER_DAY - 1 }), null);
  assert.equal(checkTripLimits(), null);
});

test('too many requests waiting for a driver', () => {
  assert.match(checkTripLimits({ waiting: MAX_OPEN, last24h: 3 }), /already have 3 requests waiting/);
});

test('too many requests in a day', () => {
  assert.match(checkTripLimits({ waiting: 0, last24h: MAX_PER_DAY }), /many requests today/);
});

test('the waiting limit is checked first', () => {
  assert.match(checkTripLimits({ waiting: MAX_OPEN, last24h: MAX_PER_DAY }), /waiting/);
});

test('messages carry Hindi text for riders', () => {
  assert.match(checkTripLimits({ waiting: MAX_OPEN }), /[\u0900-\u097F]/);
});
