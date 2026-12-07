const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeReg, regPattern } = require('../utils/registration');

test('the same number typed differently is the same car', () => {
  assert.equal(normalizeReg(' br06-eb 1116 '), 'BR06EB1116');
  const re = regPattern('BR06EB1116');
  for (const s of ['BR06EB1116', 'BR06 EB 1116', 'br06-eb-1116', ' BR 06 EB 1116 ']) assert.ok(re.test(s), s);
  for (const s of ['BR06EB11160', 'XBR06EB1116', 'BR06EB1117']) assert.equal(re.test(s), false, s);
  assert.equal(regPattern('  '), null);
});
