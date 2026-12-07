// Place suggestions for the pickup / drop / destination boxes.
// 1) our own list of well-known local places (instant, data/places.js) and the outstation towns;
// 2) OpenStreetMap search through Photon (photon.komoot.io, free; we cache answers and cap requests).
const LOCAL = require('../data/places');

const CITY_CENTRE = { Darbhanga: [26.157, 85.8995], Muzaffarpur: [26.1183, 85.3858] };
const BBOX = '83.3,24.2,88.3,27.9'; // Bihar plus the Nepal border towns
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

const toSuggestion = (p, source) => ({
  label: p.city && !p.name.includes(p.city) ? `${p.name}, ${p.city}` : p.name,
  name: p.name, area: p.city || '', lat: p.lat ?? null, lng: p.lng ?? null, source,
});

function localMatches(q, city, extra = [], limit = 6) {
  return [...LOCAL, ...extra]
    .map((p) => ({ p, s: score(p, q, city) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => toSuggestion(x.p, 'local'));
}

// Photon answer -> our suggestion shape. Only India and Nepal.
function fromPhoton(feature) {
  const p = feature.properties || {};
  if (!['IN', 'NP'].includes(p.countrycode)) return null;
  const area = [p.district || p.locality || p.suburb, p.city || p.county, p.state].filter(Boolean);
  const name = p.name || p.street;
  if (!name) return null;
  const [lng, lat] = feature.geometry?.coordinates || [];
  return { label: [name, ...area.filter((a) => a !== name)].slice(0, 3).join(', '), name, area: area.join(', '), lat: lat ?? null, lng: lng ?? null, country: p.countrycode, source: 'map' };
}

// Straight-line distance in km between two [lat, lng] points.
function km([a1, o1], [a2, o2]) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(a2 - a1) / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(r(o2 - o1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// GET a JSON url with Node's https module (works on every Node version; global fetch is missing before Node 18).
function httpsJson(url, { signal, headers } = {}) {
  const https = require('https');
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(new Error('too big')); });
      res.on('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: async () => JSON.parse(body) }));
    });
    req.on('error', reject);
    if (signal) signal.addEventListener('abort', () => req.destroy(new Error('timeout')));
  });
}
let warned = false;
const mapStatus = { last: 'not used yet' }; // shown in the X-Map-Search header, to see from outside whether map search works

const cache = new Map(); // key -> { at, items }
const CACHE_MS = 24 * 3600 * 1000;
async function photon(q, city, fetchImpl = httpsJson) {
  const key = `${norm(q)}|${city || ''}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.items;
  const [lat, lon] = CITY_CENTRE[city] || CITY_CENTRE.Darbhanga;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lon}&limit=6&lang=en&bbox=${BBOX}`;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    const r = await fetchImpl(url, { signal: ctrl.signal, headers: { 'User-Agent': 'MithilaVahan/1.0 (support@mithilavahan.in)' } });
    if (!r.ok) { mapStatus.last = `http ${r.status || 'error'}`; return []; }
    const j = await r.json();
    const items = (j.features || []).map(fromPhoton).filter(Boolean);
    mapStatus.last = `ok ${items.length}`;
    if (cache.size > 2000) cache.delete(cache.keys().next().value);
    cache.set(key, { at: Date.now(), items });
    return items;
  } catch (err) {
    mapStatus.last = `failed: ${String(err.message).slice(0, 60)}`;
    if (!warned) { warned = true; console.error('[places] map search failed:', err.message); }
    return []; // slow or down: the local list still answers
  } finally {
    clearTimeout(t);
  }
}

// Local first, then map results that are not already listed. At most `limit`.
// nearKm: for pickup/drop, keep map results within this distance of the city (India only). Towns search wider.
async function suggest(q, { city, extra = [], limit = 8, nearKm = 80, fetchImpl, localOnly = false } = {}) {
  const text = String(q || '').trim().slice(0, 80);
  if (text.length < 2) return [];
  const local = localMatches(text, city, extra);
  const centre = CITY_CENTRE[city];
  const map = (localOnly || local.length >= limit ? [] : await photon(text, city, fetchImpl))
    .filter((m) => !centre || !nearKm || (m.country === 'IN' && m.lat != null && km(centre, [m.lat, m.lng]) <= nearKm))
    .slice(0, 4);
  const seen = new Set(local.map((s) => norm(s.name)));
  const out = [...local];
  for (const m of map) {
    if (out.length >= limit) break;
    if (seen.has(norm(m.name))) continue;
    seen.add(norm(m.name));
    out.push(m);
  }
  return out;
}

module.exports = { mapStatus, suggest, localMatches, fromPhoton, score, km, _cache: cache };
