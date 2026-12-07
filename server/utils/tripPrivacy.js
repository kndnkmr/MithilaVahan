// What a driver may see of a request BEFORE accepting it, and who a request is held for.
// Before accepting: the rider's first name only (no phone, no WhatsApp, no share link).
// A request that names one vehicle is held for that vehicle's owner for 15 minutes.
const RESERVE_MS = 15 * 60 * 1000;

function toPlain(trip) {
  return trip && typeof trip.toObject === 'function' ? trip.toObject() : { ...trip };
}

// A copy of the trip that is safe to show to drivers who have not accepted it.
function forDrivers(trip) {
  const t = toPlain(trip);
  const rider = t.rider || {};
  t.rider = { _id: rider._id, name: String(rider.name || '').trim().split(/\s+/)[0] || 'Rider' };
  delete t.shareToken;
  return t;
}

const idOf = (x) => (x && x._id ? String(x._id) : x ? String(x) : '');

// True when this request is still held for a different vehicle owner than `driverId`.
function isReservedAgainst(trip, driverId, now = Date.now()) {
  const ownerId = idOf(trip.vehicle && trip.vehicle.owner);
  if (!ownerId) return false;
  const created = new Date(trip.createdAt).getTime();
  if (!Number.isFinite(created) || now - created >= RESERVE_MS) return false;
  return ownerId !== idOf(driverId);
}

// Minutes left on the hold (for messages), rounded up.
const reservedMinutesLeft = (trip, now = Date.now()) => Math.max(1, Math.ceil((RESERVE_MS - (now - new Date(trip.createdAt).getTime())) / 60000));

module.exports = { RESERVE_MS, forDrivers, isReservedAgainst, reservedMinutesLeft };
