// OpenStreetMap place search (Photon by komoot, free, no key), called from the visitor's browser.
// (Photon refuses requests from our hosting provider, so the server cannot do this for us.)
// Pickup/drop: India only and within 80 km of the city. Destinations: anywhere in the Bihar / Nepal-border box.
const CITY_CENTRE = { Darbhanga: [26.157, 85.8995], Muzaffarpur: [26.1183, 85.3858] };
const BBOX = '83.3,24.2,88.3,27.9';

export function km([a1, o1], [a2, o2]) {
  const r = (d) => (d * Math.PI) / 180;
  const h = Math.sin(r(a2 - a1) / 2) ** 2 + Math.cos(r(a1)) * Math.cos(r(a2)) * Math.sin(r(o2 - o1) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function fromPhoton(feature) {
  const p = (feature && feature.properties) || {};
  if (!['IN', 'NP'].includes(p.countrycode)) return null;
  const name = p.name || p.street;
  if (!name) return null;
  const area = [p.district || p.locality || p.suburb, p.city || p.county, p.state].filter(Boolean);
  const [lng, lat] = (feature.geometry && feature.geometry.coordinates) || [];
  return {
    label: [name, ...area.filter((a) => a !== name)].slice(0, 3).join(', '),
    name, area: area.join(', '), lat: lat ?? null, lng: lng ?? null, country: p.countrycode, source: 'map',
  };
}

// Keep what makes sense for this box. `town` = the outstation destination box.
export function keepNearby(items, { city, town }) {
  const centre = CITY_CENTRE[city];
  return items.filter((m) => town || !centre || (m.country === 'IN' && m.lat != null && km(centre, [m.lat, m.lng]) <= 80));
}

const cache = new Map();
export async function mapSearch(q, { city, town, signal } = {}) {
  const key = `${q.toLowerCase()}|${city || ''}|${town ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  const [lat, lon] = CITY_CENTRE[city] || CITY_CENTRE.Darbhanga;
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${lat}&lon=${lon}&limit=8&lang=en&bbox=${BBOX}`;
  try {
    const r = await fetch(url, { signal });
    if (!r.ok) return [];
    const j = await r.json();
    const items = keepNearby((j.features || []).map(fromPhoton).filter(Boolean), { city, town }).slice(0, 4);
    if (cache.size > 300) cache.delete(cache.keys().next().value);
    cache.set(key, items);
    return items;
  } catch {
    return [];
  }
}
