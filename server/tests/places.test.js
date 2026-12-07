const test = require('node:test');
const assert = require('node:assert/strict');
const { suggest, localMatches, fromPhoton, km, _cache } = require('../utils/places');

const fakeFetch = (features) => async () => ({ ok: true, json: async () => ({ features }) });
const feat = (name, lat, lng, extra = {}) => ({ geometry: { coordinates: [lng, lat] }, properties: { name, countrycode: 'IN', city: 'Darbhanga', state: 'Bihar', ...extra } });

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
  const [tower] = localMatches('tower chowk', 'Darbhanga');
  assert.equal(tower.lat, null);
});

test('map results: India only, near the city, no duplicates of our own list, at most 4', async () => {
  _cache.clear();
  const features = [
    feat('Darbhanga Junction (railway station)', 26.15, 85.9), // same as ours, dropped
    feat('Kathalbari Chowk', 26.16, 85.9),
    feat('Far away place', 25.6, 85.1), // Patna, > 80 km
    feat('Kathal', 26.7, 85.9, { countrycode: 'NP' }),
    feat('A', 26.15, 85.9), feat('B', 26.15, 85.9), feat('C', 26.15, 85.9), feat('D', 26.15, 85.9),
  ];
  const r = await suggest('darbhanga jun kathal', { city: 'Darbhanga', fetchImpl: fakeFetch(features) });
  const map = r.filter((x) => x.source === 'map').map((x) => x.name);
  assert.ok(!map.includes('Far away place') && !map.includes('Kathal'));
  assert.ok(map.length <= 4);
});

test('a slow or broken map service still returns our own matches', async () => {
  _cache.clear();
  const r = await suggest('dmch', { city: 'Darbhanga', fetchImpl: async () => { throw new Error('down'); } });
  assert.equal(r[0].source, 'local');
  assert.deepEqual(await suggest('d', { city: 'Darbhanga' }), []); // too short
});

test('photon features become readable labels', () => {
  const s = fromPhoton(feat('Kathalbari Chowk', 26.16, 85.9, { district: 'Shastri Nagar' }));
  assert.equal(s.label, 'Kathalbari Chowk, Shastri Nagar, Darbhanga');
  assert.equal(fromPhoton({ properties: { name: 'X', countrycode: 'US' }, geometry: { coordinates: [0, 0] } }), null);
  assert.ok(Math.abs(km([26.157, 85.8995], [26.1183, 85.3858]) - 51) < 3); // Darbhanga to Muzaffarpur ~51 km straight line
});

test('localOnly answers from our list without calling the map service', async () => {
  _cache.clear();
  let called = 0;
  const r = await suggest('station', { city: 'Darbhanga', localOnly: true, fetchImpl: async () => { called++; return { ok: true, json: async () => ({ features: [] }) }; } });
  assert.equal(called, 0);
  assert.ok(r.length > 0 && r.every((x) => x.source === 'local'));
});
