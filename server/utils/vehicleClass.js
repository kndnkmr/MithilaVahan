// Car classes, features and the per-vehicle "price for your trip" shown in the vehicle list.
const { estimateFare, INDICATIVE } = require('./fare');

const CATEGORIES = ['hatchback', 'sedan', 'suv', 'muv'];
const FEATURES = ['ac', 'carrier', 'decorated']; // decorated = wedding-ready

// Indicative rates for a car class when the owner has not set their own. Mirrors the /fares page.
const CLASS_RATES = {
  hatchback: { baseFare: 50, perKm: 10, perDay: 2200 },
  sedan: { baseFare: 50, perKm: 11, perDay: 2500 },
  suv: { baseFare: 80, perKm: 14, perDay: 3200 },
  muv: { baseFare: 80, perKm: 14, perDay: 3200 },
};

const has = (model, words) => words.some((w) => model.includes(w));

// Best guess of a car's class from its model name and seats. Only cars have a class.
function guessCategory(model, capacity, type = 'car') {
  if (type !== 'car') return '';
  const m = String(model || '').toLowerCase();
  if (has(m, ['ertiga', 'innova', 'xylo', 'marazzo', 'carens', 'triber', 'crysta', 'hycross', 'kia carnival', 'carnival', 'tavera', 'enjoy'])) return 'muv';
  if (has(m, ['scorpio', 'bolero', 'creta', 'brezza', 'fortuner', 'thar', 'xuv', 'venue', 'sonet', 'nexon', 'seltos', 'harrier', 'safari', 'hector', 'ecosport', 'duster', 'punch', 'magnite', 'kushaq', 'taigun', 'endeavour', 'suv'])) return 'suv';
  if (has(m, ['dzire', 'etios', 'amaze', 'aura', 'verna', 'ciaz', 'city', 'xcent', 'tigor', 'sedan', 'honda', 'sunny', 'linea', 'rapid', 'vento', 'slavia', 'virtus', 'accord', 'camry', 'octavia'])) return 'sedan';
  if (has(m, ['swift', 'alto', 'wagon', 'i10', 'i20', 'santro', 'tiago', 'celerio', 'kwid', 'eon', 'baleno', 'figo', 'ritz', 'polo', 'glanza', 'altroz', 'hatch', 's-presso', 'spresso', 'ignis', 'beat'])) return 'hatchback';
  const seats = Number(capacity) || 0;
  if (seats >= 6) return 'muv';
  return '';
}

// The class to show: what the owner set, else our guess from the model.
function categoryOf(v) {
  return v.category || guessCategory(v.model, v.capacity, v.type);
}

// Clean the class and features coming from a form (or admin) request body.
function cleanClass(body = {}, type) {
  const out = {};
  if (body.category !== undefined) {
    out.category = type && type !== 'car' ? '' : (CATEGORIES.includes(body.category) ? body.category : '');
  }
  if (body.features !== undefined) {
    out.features = Array.isArray(body.features) ? [...new Set(body.features.filter((f) => FEATURES.includes(f)))] : [];
  }
  return out;
}

// { low, high, own } = rough price for a trip with this vehicle, or null when we cannot say honestly
// (a luxury car with no rate of its own). `own` is true when it comes from the owner's own rates.
function vehicleEstimate(v, { mode = 'outstation', km = 0, days = 1, tripType = 'one-way' } = {}) {
  const ownRates = (v.perKmRate || 0) > 0 || (v.perDayRate || 0) > 0;
  let rate = null;
  if (!ownRates) {
    if (v.isLuxury) return null;
    rate = v.type === 'car' ? CLASS_RATES[categoryOf(v)] || INDICATIVE.car : INDICATIVE[v.type];
    if (!rate) return null;
  }
  const veh = ownRates
    ? { baseFare: v.baseFare, perKmRate: v.perKmRate, perDayRate: v.perDayRate }
    : { baseFare: rate.baseFare, perKmRate: rate.perKm, perDayRate: rate.perDay };
  if (mode !== 'hire' && !(Number(km) > 0)) return null;
  const mid = estimateFare({ mode, vehicle: veh, distanceKm: Number(km) || 0, days, tripType });
  if (!mid) return null;
  const spread = ownRates ? 0.1 : 0.15;
  const r10 = (n) => Math.round(n / 10) * 10;
  return { low: r10(mid * (1 - spread)), high: r10(mid * (1 + spread)), own: ownRates };
}

module.exports = { CATEGORIES, FEATURES, CLASS_RATES, guessCategory, categoryOf, cleanClass, vehicleEstimate };
