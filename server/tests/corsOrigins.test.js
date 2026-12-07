const test = require('node:test');
const assert = require('node:assert/strict');
const { isAllowedOrigin, originCheck } = require('../utils/corsOrigins');

const prod = { NODE_ENV: 'production' };

test('your own sites are allowed, other sites are not', () => {
  assert.equal(isAllowedOrigin('https://www.mithilavahan.in', prod), true);
  assert.equal(isAllowedOrigin('https://mithilavahan.in/', prod), true);
  assert.equal(isAllowedOrigin('https://evil.example', prod), false);
  assert.equal(isAllowedOrigin('https://www.mithilavahan.in.evil.example', prod), false);
  assert.equal(isAllowedOrigin('http://www.mithilavahan.in', prod), false); // plain http is not the same origin
});

test('requests without an Origin (uptime check, curl) pass', () => {
  assert.equal(isAllowedOrigin(undefined, prod), true);
  assert.equal(isAllowedOrigin('', prod), true);
});

test('localhost works only outside production', () => {
  assert.equal(isAllowedOrigin('http://localhost:5173', { NODE_ENV: 'development' }), true);
  assert.equal(isAllowedOrigin('http://localhost:5173', prod), false);
});

test('extra origins come from the environment', () => {
  const env = { ...prod, CORS_ORIGINS: 'https://staging.example.com, https://b.example.com', CLIENT_URL: 'https://c.example.com/' };
  for (const o of ['https://staging.example.com', 'https://b.example.com', 'https://c.example.com']) assert.equal(isAllowedOrigin(o, env), true, o);
});

test('originCheck answers through the callback', () => {
  let got;
  originCheck(prod)('https://evil.example', (e, ok) => { got = [e, ok]; });
  assert.deepEqual(got, [null, false]);
});
