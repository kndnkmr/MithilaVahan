// The booking funnel: anonymous event counts per day, plus real trips and sign-ups from the database.
const IST_MS = 5.5 * 3600 * 1000;

// Only these names are recorded; anything else is ignored so the public endpoint can't be used to fill the database.
const EVENTS = {
  find_view: 'Opened Find a ride',
  find_book: 'Tapped Book on a car',
  find_request: 'Sent a request (no car matched)',
  book_view: 'Opened the booking form',
  tour_view: 'Opened Tours',
  tour_plan: 'Tapped Plan this tour',
};

const dayKey = (now = new Date()) => new Date(now.getTime() + IST_MS).toISOString().slice(0, 10);
// The day key `days - 1` days before today (so days=7 covers today and the 6 days before).
const sinceDay = (days, now = new Date()) => dayKey(new Date(now.getTime() - (Math.max(1, days) - 1) * 86400000));
// The instant that day began in India time.
const dayStart = (key) => new Date(new Date(`${key}T00:00:00Z`).getTime() - IST_MS);

const isEvent = (name) => Object.prototype.hasOwnProperty.call(EVENTS, name);
const pct = (n, of) => (of > 0 ? Math.round((n / of) * 100) : null);

// rows: [{ name, count }] for the period. real: { trips, signups } counted from the database.
function summarize(rows, real = {}) {
  const c = {};
  for (const r of rows) c[r.name] = (c[r.name] || 0) + (r.count || 0);
  const get = (k) => c[k] || 0;
  const picked = get('find_book') + get('find_request');
  const steps = [
    { key: 'find_view', label: EVENTS.find_view, count: get('find_view'), of: null },
    { key: 'picked', label: 'Chose a car or sent a request', count: picked, of: 'find_view' },
    { key: 'book_view', label: EVENTS.book_view, count: get('book_view'), of: 'picked' },
    { key: 'trips', label: 'Trip requests made', count: real.trips || 0, of: 'book_view' },
  ];
  const counts = Object.fromEntries(steps.map((s) => [s.key, s.count]));
  return {
    steps: steps.map((s) => ({ ...s, pctOfPrev: s.of ? pct(s.count, counts[s.of]) : null })),
    extras: [
      { label: EVENTS.find_request, count: get('find_request') },
      { label: EVENTS.tour_view, count: get('tour_view') },
      { label: EVENTS.tour_plan, count: get('tour_plan') },
      { label: 'New sign-ups', count: real.signups || 0 },
    ],
  };
}

module.exports = { EVENTS, isEvent, dayKey, sinceDay, dayStart, summarize };
