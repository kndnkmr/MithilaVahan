// Builds the Mongo filter for the admin Trips tab from query parameters. Pure, so it is unit-tested.
// Only whitelisted values are used, so a crafted query string cannot inject operators.
const MODES = ['trip', 'hire', 'outstation', 'airport'];
const TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];
const STATUSES = ['requested', 'accepted', 'started', 'completed', 'cancelled'];
const DAY = 24 * 60 * 60 * 1000;
const RANGES = { today: 1, '7d': 7, '30d': 30, '90d': 90 };

// Filter on everything except the status (also used for the per-status counts).
function baseFilter(query = {}, now = Date.now()) {
  const f = {};
  if (MODES.includes(query.mode)) f.mode = query.mode;
  if (TYPES.includes(query.vehicleType)) f.vehicleType = query.vehicleType;
  if (typeof query.city === 'string' && query.city.trim()) f.city = String(query.city).trim().slice(0, 60);
  if (RANGES[query.range]) {
    // "today" means since the start of today in India (IST = UTC+5:30).
    const start = query.range === 'today'
      ? Math.floor((now + 330 * 60000) / DAY) * DAY - 330 * 60000
      : now - RANGES[query.range] * DAY;
    f.createdAt = { $gte: new Date(start) };
  }
  return f;
}

const statusFilter = (query = {}) => (STATUSES.includes(query.status) ? { status: query.status } : {});

// How many trips to return: default 50, up to 200.
const pageLimit = (query = {}) => Math.min(200, Math.max(10, parseInt(query.limit, 10) || 50));

module.exports = { baseFilter, statusFilter, pageLimit, MODES, TYPES, STATUSES, RANGES };
