const test = require('node:test');
const assert = require('node:assert/strict');
const { suggest, localMatches } = require('../utils/places');

test('our own places match the start of any word, and spellings people use', () => {
  assert.equal(localMatches('dmch', 'Darbhanga')[0].name, 'DMCH (Darbhanga Medical College & Hospital)');
  assert.equal(localMatches('lehria', 'Darbhanga')[0].name.startsWith('Laheriasarai'), true);
  assert.equal(localMatches('tower', 'Darbhanga')[0].label, 'Tower Chowk, Darbhanga');
  assert.equal(localMatches('zzzz', 'Darbhanga').length, 0);
});

test('the chosen city comes first', () => {
  assert.match(localMatches('station', 'Muzaffarpur')[0].label, /Muzaffarpur Junction/);
  assert.match(localMatches('station', 'Darbhanga')[0].label, /Darbhanga Junction/);
});

test('mapped places carry coordinates; unmapped ones are suggested by name', () => {
  const [dmch] = localMatches('dmch', 'Darbhanga');
  assert.ok(dmch.lat > 26 && dmch.lng > 85);
  assert.equal(localMatches('tower chowk', 'Darbhanga')[0].lat, null);
});

test('too short gives nothing; towns are offered when passed in', () => {
  assert.deepEqual(suggest('d', { city: 'Darbhanga' }), []);
  const r = suggest('sita', { extra: [{ name: 'Sitamarhi', city: '', alias: '' }] });
  assert.equal(r[0].label, 'Sitamarhi');
});
