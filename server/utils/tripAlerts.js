// Who hears about a new booking request, and how.
//   Admin:  email + web push + live toast in the admin panel (every new request).
//   Owner:  if the rider picked a specific vehicle, its owner gets a push at once, online or not.
//   Drivers: approved, online drivers in the city who own a matching vehicle, nearest-first, capped.
// Nothing here may break the booking: every step is best-effort.
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const { sendEmail, shell, row, SITE } = require('./email');
const { sendPushToUser } = require('./push');
const { emitToUser } = require('../socket');
const { contactButtons } = require('./queryAlerts');
const { emitNewTripToCity } = require('../socket');
const { forDrivers } = require('./tripPrivacy');
const Trip = require('../models/Trip');

const MAX_DRIVER_PUSHES = 15;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const MODE = { trip: 'City ride', hire: 'Full-day hire', outstation: 'Outstation', airport: 'Airport transfer' };
const istTime = (d) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// One line describing the trip, used in every message.
function tripLine(trip) {
  const to = trip.mode === 'outstation' ? trip.destination : trip.drop && trip.drop.address;
  const from = trip.pickup && trip.pickup.address;
  return `${MODE[trip.mode] || 'Trip'}, ${trip.vehicleType}: ${clip(from, 40)}${to ? ` → ${clip(to, 30)}` : ''}`;
}

// Who to push, without touching the database. `nearestIds` were already pinged by the nearest-driver step.
// Returns { owner, drivers } as string ids. The owner is never also in the driver list.
function pickRecipients({ ownerId, nearestIds = [], matchingIds = [], cap = MAX_DRIVER_PUSHES }) {
  const owner = ownerId ? String(ownerId) : null;
  const seen = new Set(owner ? [owner] : []);
  const drivers = [];
  for (const id of matchingIds.map(String)) {
    if (seen.has(id) || nearestIds.map(String).includes(id)) continue;
    seen.add(id);
    drivers.push(id);
    if (drivers.length >= cap) break;
  }
  return { owner, drivers };
}

// ---- pure builders ----
function adminAlert(trip, rider, vehicle) {
  const who = rider ? clip(rider.name, 30) : 'A rider';
  return {
    subject: `MithilaVahan: new booking request, ${MODE[trip.mode] || 'trip'} (${trip.vehicleType})`,
    html: shell('New booking request',
      row('Rider', esc(rider && rider.name)) + row('Phone', esc(rider && rider.phone)) +
      row('Trip', esc(MODE[trip.mode] || trip.mode)) + row('Vehicle', esc(vehicle ? `${vehicle.model} (${vehicle.type})` : `${trip.vehicleType}, any available`)) +
      row('City', esc(trip.city)) + row('Pickup', esc(trip.pickup && trip.pickup.address)) +
      row('Drop / destination', esc(trip.mode === 'outstation' ? trip.destination : trip.drop && trip.drop.address)) +
      row('When', esc(istTime(trip.scheduledAt || trip.createdAt))) +
      (contactButtons(rider && rider.name, rider && rider.phone, 'booking request') || '') +
      `<p style="margin-top:14px;"><a href="${SITE}/admin">Open Admin &gt; Trips</a></p>`),
    push: { title: 'New booking request', body: `${who}: ${tripLine(trip)}` },
  };
}
const ownerPush = (trip, vehicle) => ({
  title: `Booking request for your ${vehicle ? vehicle.model : 'vehicle'}`,
  body: `${tripLine(trip)}. Tap to accept. / आपकी गाड़ी के लिए बुकिंग रिक्वेस्ट। स्वीकार करें।`,
  url: '/driver',
});
const driverPush = (trip) => ({
  title: 'New trip request / नई ट्रिप रिक्वेस्ट',
  body: `${tripLine(trip)}. Tap to accept.`,
  url: '/driver',
});

// ---- delivery ----
async function notifyAdmins(trip, rider, vehicle) {
  const built = adminAlert(trip, rider, vehicle);
  const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
  if (to) await sendEmail({ to, subject: built.subject, html: built.html });
  const admins = await User.find({ role: 'admin', isSuspended: { $ne: true } }).select('_id').lean();
  for (const a of admins) {
    emitToUser(String(a._id), 'admin:query', { kind: 'trip', title: built.push.title, body: built.push.body });
    Promise.resolve(sendPushToUser(a._id, { ...built.push, url: '/admin' })).catch(() => {});
  }
}

// Online approved drivers in the city who own an approved, listed vehicle of the requested type.
async function matchingDriverIds(trip) {
  const owners = await Vehicle.distinct('owner', { type: trip.vehicleType, city: trip.city, approvalStatus: 'approved', isActive: true });
  if (!owners.length) return [];
  const drivers = await User.find({ _id: { $in: owners }, role: 'driver', driverStatus: 'approved', isOnline: true, isSuspended: { $ne: true } }).select('_id').lean();
  return drivers.map((d) => d._id);
}

// Called once after a trip is created. `nearestIds`: drivers the nearest-driver step already pinged.
async function notifyNewTrip({ trip, rider, vehicle, nearestIds = [], held = false }) {
  try { await notifyAdmins(trip, rider, vehicle); } catch (err) { console.error('[trip-alert:admin]', err.message); }
  try {
    const ownerId = vehicle && vehicle.owner && (vehicle.owner._id || vehicle.owner);
    // While a request is held for its vehicle's owner, other drivers are not told about it yet.
    const { owner, drivers } = pickRecipients({ ownerId, nearestIds, matchingIds: held ? [] : await matchingDriverIds(trip) });
    if (owner) {
      emitToUser(owner, 'trip:nearby', forDrivers(trip));
      Promise.resolve(sendPushToUser(owner, ownerPush(trip, vehicle))).catch(() => {});
    }
    for (const id of drivers) Promise.resolve(sendPushToUser(id, driverPush(trip))).catch(() => {});
    return { owner: !!owner, drivers: drivers.length };
  } catch (err) {
    console.error('[trip-alert:drivers]', err.message);
    return { owner: false, drivers: 0 };
  }
}

// 15 minutes after a held request: if nobody took it, open it to every matching driver.
async function releaseHeldTrip(tripId) {
  const trip = await Trip.findById(tripId).populate('rider', 'name').populate('vehicle', 'owner model');
  if (!trip || trip.status !== 'requested') return false;
  emitNewTripToCity(trip.city, forDrivers(trip));
  const ownerId = trip.vehicle && trip.vehicle.owner;
  const { drivers } = pickRecipients({ ownerId, matchingIds: await matchingDriverIds(trip) });
  for (const id of drivers) Promise.resolve(sendPushToUser(id, driverPush(trip))).catch(() => {});
  return true;
}

module.exports = { releaseHeldTrip, tripLine, pickRecipients, adminAlert, ownerPush, driverPush, notifyNewTrip, MAX_DRIVER_PUSHES };
