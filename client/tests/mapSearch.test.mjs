import test from 'node:test';
import assert from 'node:assert';
import { fromPhoton, keepNearby, km } from '../src/services/mapSearch.js';

const feat = (name, lat, lng, extra = {}) => ({ geometry: { coordinates: [lng, lat] }, properties: { name, countrycode: 'IN', city: 'Darbhanga', state: 'Bihar', ...extra } });

test('photon places become readable labels; other countries are dropped', () => {
  assert.strictEqual(fromPhoton(feat('Kathalbari Chowk', 26.16, 85.9, { district: 'Shastri Nagar' })).label, 'Kathalbari Chowk, Shastri Nagar, Darbhanga');
  assert.strictEqual(fromPhoton({ properties: { name: 'X', countrycode: 'US' }, geometry: { coordinates: [0, 0] } }), null);
  assert.strictEqual(fromPhoton({ properties: { countrycode: 'IN' }, geometry: { coordinates: [0, 0] } }), null);
});

test('pickup/drop keeps India within 80 km of the city; destinations keep everything', () => {
  const items = [feat('Near', 26.16, 85.9), feat('Patna', 25.6, 85.1), feat('Nepal side', 26.5, 85.9, { countrycode: 'NP' })].map(fromPhoton);
  assert.deepStrictEqual(keepNearby(items, { city: 'Darbhanga' }).map((x) => x.name), ['Near']);
  assert.strictEqual(keepNearby(items, { city: 'Darbhanga', town: true }).length, 3);
  assert.ok(Math.abs(km([26.157, 85.8995], [26.1183, 85.3858]) - 51) < 3);
});
