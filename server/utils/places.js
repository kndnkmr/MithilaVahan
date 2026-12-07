// Place suggestions for the pickup / drop / destination boxes: our own list of well-known local places
// (data/places.js) plus the outstation towns. The OpenStreetMap search runs in the browser
// (client/src/services/mapSearch.js) because Photon refuses requests from our hosting provider.
const LOCAL = require('../data/places');

const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9\u0900-\u097f ]+/g, ' ').replace(/\s+/g, ' ').trim();

// Score how well a place matches what was typed: every typed word must start a word of the name/alias/city.
function score(place, q, city) {
  const words = norm(q).split(' ').filter(Boolean);
  if (!words.length) return 0;
  const hay = norm(`${place.name} ${place.alias || ''} ${place.city}`).split(' ');
  let s = 0;
  for (const w of words) {
    const hit = hay.findIndex((h) => h.startsWith(w));
    if (hit < 0) return 0;
    s += hit === 0 ? 3 : 2;
  }
  if (norm(place.name).startsWith(norm(q))) s += 3;
  if (city && place.city === city) s += 2;
  return s;
}

const toSuggestion = (p) => ({
  label: p.city && !p.name.includes(p.city) ? `${p.name}, ${p.city}` : p.name,
  name: p.name, area: p.city || '', lat: p.lat ?? null, lng: p.lng ?? null, source: 'local',
});

function localMatches(q, city, extra = [], limit = 6) {
  return [...LOCAL, ...extra]
    .map((p) => ({ p, s: score(p, q, city) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => toSuggestion(x.p));
}

function suggest(q, { city, extra = [] } = {}) {
  const text = String(q || '').trim().slice(0, 80);
  if (text.length < 2) return [];
  return localMatches(text, city, extra);
}

module.exports = { suggest, localMatches, score };
