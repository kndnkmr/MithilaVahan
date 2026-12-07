// Counting visits to a driver's public profile, for the driver's "Promote me" stats.
// Kept simple: one running total plus a count for the current month (India time), no per-visit records.
const IST_MS = 5.5 * 3600 * 1000;
const THROTTLE_MS = 30 * 60 * 1000;

// "2026-05" for the month a moment falls in, in India time.
function monthKey(now = new Date()) {
  const d = new Date(now.getTime() + IST_MS);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

// The instant the current India-time month began (as a real Date).
function monthStart(now = new Date()) {
  const d = new Date(now.getTime() + IST_MS);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - IST_MS);
}

// New { month, count, total } after one more visit. A new month starts the monthly count again.
function bumpViews(prev, now = new Date()) {
  const key = monthKey(now);
  const p = prev || {};
  const count = p.month === key ? (p.count || 0) : 0;
  return { month: key, count: count + 1, total: (p.total || 0) + 1 };
}

// What to show: the monthly count is 0 if the stored month is an earlier one.
function viewsThisMonth(stored, now = new Date()) {
  const s = stored || {};
  return { month: s.month === monthKey(now) ? (s.count || 0) : 0, total: s.total || 0 };
}

// Same visitor opening the same profile again within 30 minutes counts once.
// `seen` is a Map kept by the caller; old entries are dropped as we go.
function shouldCountView(seen, visitor, driverId, now = Date.now()) {
  if (seen.size > 5000) for (const [k, t] of seen) if (now - t > THROTTLE_MS) seen.delete(k);
  const key = `${visitor}|${driverId}`;
  const last = seen.get(key);
  if (last && now - last < THROTTLE_MS) return false;
  seen.set(key, now);
  return true;
}

module.exports = { monthKey, monthStart, bumpViews, viewsThisMonth, shouldCountView, THROTTLE_MS };
