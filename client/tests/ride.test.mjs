import test from 'node:test';
import assert from 'node:assert';
import { bookingLink, PLANS, MAIN_TYPES, MORE_TYPES, CAR_CLASSES, FEATURES, classLabel } from '../src/data/ride.js';
import { TOURS } from '../src/data/tours.js';
import { DESTINATIONS } from '../src/data/destinations.js';

const q = (url) => Object.fromEntries(new URL(url, 'https://x.test').searchParams);

test('booking link for a chosen car carries the car, city and trip', () => {
  const v = { _id: 'v1', type: 'car', city: 'Darbhanga' };
  const p = q(bookingLink({ vehicle: v, plan: { mode: 'outstation' }, to: 'Patna', km: 140, tripType: 'round-trip' }));
  assert.deepStrictEqual(p, { vehicleId: 'v1', type: 'car', city: 'Darbhanga', mode: 'outstation', to: 'Patna', tripType: 'round-trip', km: '140' });
});

test('booking link only includes what the plan uses', () => {
  const city = q(bookingLink({ type: 'car', plan: { mode: 'trip' }, to: 'Patna', tripType: 'round-trip', km: 8, days: 3 }));
  assert.deepStrictEqual(city, { type: 'car', mode: 'trip', km: '8' }); // no destination, trip type or days for a city ride
  const hire = q(bookingLink({ type: 'car', plan: { mode: 'hire' }, days: 2, note: 'Wedding booking' }));
  assert.deepStrictEqual(hire, { type: 'car', mode: 'hire', days: '2', note: 'Wedding booking' });
  assert.deepStrictEqual(q(bookingLink({})), { type: 'car' });
});

test('values with spaces and symbols survive the round trip', () => {
  const p = q(bookingLink({ type: 'car', city: 'Muzaffarpur', plan: { mode: 'outstation' }, to: 'Bodh Gaya', note: 'Tour: A & B' }));
  assert.strictEqual(p.to, 'Bodh Gaya');
  assert.strictEqual(p.note, 'Tour: A & B');
});

test('car and auto lead, every other vehicle is under more, and nothing is listed twice', () => {
  assert.deepStrictEqual(MAIN_TYPES.map((t) => t.key), ['car', 'auto']);
  const all = [...MAIN_TYPES, ...MORE_TYPES].map((t) => t.key);
  assert.strictEqual(new Set(all).size, all.length);
  assert.deepStrictEqual([...all].sort(), ['auto', 'bike', 'bus', 'car', 'tempo', 'truck']);
});

test('car classes and features match what the server accepts', () => {
  assert.deepStrictEqual(CAR_CLASSES.map((c) => c.key), ['hatchback', 'sedan', 'suv', 'muv']);
  assert.deepStrictEqual(FEATURES.map((f) => f.key), ['ac', 'carrier', 'decorated']);
  assert.strictEqual(classLabel('suv', 'en'), 'SUV');
  assert.strictEqual(classLabel('nope', 'en'), '');
});

test('plans use booking modes the form knows', () => {
  for (const p of PLANS) assert.ok(['trip', 'hire', 'outstation', 'airport'].includes(p.mode), p.key);
});

test('every tour points at a real destination and has English and Hindi text', () => {
  const names = new Set(DESTINATIONS.map((d) => d.name));
  for (const t of TOURS) {
    assert.ok(names.has(t.to), `${t.key} -> ${t.to}`);
    assert.ok(t.en && t.hi && t.stopsEn && t.stopsHi && t.days && t.daysHi, t.key);
    assert.ok(t.km > 0, t.key);
  }
  assert.strictEqual(new Set(TOURS.map((t) => t.key)).size, TOURS.length);
});

test('every destination has Hindi text', async () => {
  const { DEST_HI } = await import('../src/data/destinationsHi.js');
  for (const d of DESTINATIONS) assert.ok(DEST_HI[d.name] && DEST_HI[d.name].desc && DEST_HI[d.name].long, d.name);
});

test('every blog article has a Hindi title and summary', async () => {
  const { BLOG_HI } = await import('../src/data/blogHi.js');
  const { ARTICLES } = await import('../src/data/blogData.js');
  for (const a of ARTICLES) assert.ok(BLOG_HI[a.slug] && BLOG_HI[a.slug][0] && BLOG_HI[a.slug][1], a.slug);
});

test('every blog article has Hindi text that lines up with the English, block by block', async () => {
  const { BLOG_BODY_HI } = await import('../src/data/blogBodyHi.js');
  const { ARTICLES } = await import('../src/data/blogData.js');
  for (const a of ARTICLES) {
    const hi = BLOG_BODY_HI[a.slug];
    assert.ok(hi && hi.cta, a.slug);
    assert.strictEqual(hi.body.length, a.body.length, `${a.slug}: ${hi.body.length} Hindi blocks for ${a.body.length} English`);
    hi.body.forEach((t, i) => assert.ok(/[\u0900-\u097F]/.test(t), `${a.slug} block ${i}`));
  }
});
