// Admin: dashboard stats, approve drivers/vehicles, manage cities and users.

const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Trip = require('../models/Trip');
const City = require('../models/City');
const Settings = require('../models/Settings');
const { getDriverSetup } = require('../utils/driverSetup');
const { findNeedsHelp, RULES } = require('../utils/needsHelp');

// GET /api/admin/stats
async function stats(req, res) {
  const Enquiry = require('../models/Enquiry');
  const Complaint = require('../models/Complaint');
  const [riders, drivers, pendingDrivers, vehicles, pendingVehicles, trips, newEnquiries, openComplaints] = await Promise.all([
    User.countDocuments({ role: 'rider', isDeleted: { $ne: true } }),
    User.countDocuments({ role: 'driver', isDeleted: { $ne: true } }),
    User.countDocuments({ role: 'driver', driverStatus: 'pending', isDeleted: { $ne: true } }),
    Vehicle.countDocuments({}),
    Vehicle.countDocuments({ approvalStatus: 'pending' }),
    Trip.countDocuments({}),
    Enquiry.countDocuments({ status: 'new' }),
    Complaint.countDocuments({ status: 'open' }),
  ]);
  res.json({ riders, drivers, pendingDrivers, vehicles, pendingVehicles, trips, newEnquiries, openComplaints });
}

// GET /api/admin/drivers?status=pending
async function listDrivers(req, res) {
  const filter = { role: 'driver', isDeleted: { $ne: true } };
  if (req.query.status) filter.driverStatus = req.query.status;
  // Exclude sensitive fields (never expose password / reset tokens).
  const drivers = await User.find(filter)
    .select('-password -resetPasswordToken -resetPasswordExpire')
    .sort({ createdAt: -1 })
    .lean();

  // Attach each driver's vehicles so the admin can review everything at once.
  const ids = drivers.map((d) => d._id);
  const allVehicles = await Vehicle.find({ owner: { $in: ids } })
    .select('type model registrationNumber capacity city photos approvalStatus perKmRate perDayRate baseFare owner')
    .lean();
  const byOwner = {};
  for (const v of allVehicles) {
    const k = String(v.owner);
    (byOwner[k] = byOwner[k] || []).push(v);
  }

  const enriched = drivers.map((d) => {
    const vehicles = byOwner[String(d._id)] || [];
    const setup = getDriverSetup(d, vehicles.length > 0);
    return { ...d, setup, vehicles };
  });

  res.json({ drivers: enriched });
}

// GET /api/admin/riders  (list riders/customers for management)
async function listRiders(req, res) {
  const riders = await User.find({ role: 'rider', isDeleted: { $ne: true } })
    .select('name phone city isSuspended createdAt ratingAvg ratingCount')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ riders });
}

// PUT /api/admin/drivers/:id/status  { status: 'approved'|'rejected' }
async function setDriverStatus(req, res) {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const driver = await User.findById(req.params.id);
  if (!driver || driver.role !== 'driver') {
    return res.status(404).json({ message: 'Driver not found' });
  }
  driver.driverStatus = status;
  if (status !== 'approved') driver.isOnline = false;
  await driver.save();
  res.json({ message: `Driver ${status}`, driver });
}

// GET /api/admin/vehicles?status=pending
async function listVehicles(req, res) {
  const filter = {};
  if (req.query.status) filter.approvalStatus = req.query.status;
  const vehicles = await Vehicle.find(filter)
    .populate('owner', 'name phone')
    .sort({ createdAt: -1 });
  res.json({ vehicles });
}

// PUT /api/admin/vehicles/:id/status  { status: 'approved'|'rejected' }
async function setVehicleStatus(req, res) {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  const vehicle = await Vehicle.findById(req.params.id).populate('owner', 'name email phone');
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
  if (status === 'approved') {
    const { findRegClash } = require('../utils/registration');
    const clash = await findRegClash(vehicle.registrationNumber, vehicle._id);
    if (clash && clash.approvalStatus === 'approved') {
      return res.status(400).json({ message: `Another approved vehicle (${clash.model}) already has registration ${vehicle.registrationNumber}. Reject the duplicate instead.` });
    }
  }
  vehicle.approvalStatus = status;
  await vehicle.save();

  // Email the owner about the approval/rejection (best-effort; needs their email).
  if (status === 'approved' || status === 'rejected') {
    try {
      const { notifyOwnerVehicleStatus } = require('../utils/email');
      notifyOwnerVehicleStatus(vehicle, vehicle.owner, status);
    } catch (_) {}
  }

  res.json({ message: `Vehicle ${status}`, vehicle });
}

// POST /api/admin/cities  (add a city)
async function addCity(req, res) {
  const { name, state, center, fareSlabs } = req.body;
  if (!name) return res.status(400).json({ message: 'City name required' });
  const exists = await City.findOne({ name });
  if (exists) return res.status(400).json({ message: 'City already exists' });
  const city = await City.create({ name, state, center, fareSlabs });
  res.status(201).json({ message: 'City added', city });
}

// PUT /api/admin/cities/:id  (edit fare slabs / toggle active)
async function updateCity(req, res) {
  const city = await City.findById(req.params.id);
  if (!city) return res.status(404).json({ message: 'City not found' });
  const { fareSlabs, isActive, center, state } = req.body;
  if (fareSlabs !== undefined) city.fareSlabs = fareSlabs;
  if (isActive !== undefined) city.isActive = isActive;
  if (center !== undefined) city.center = center;
  if (state !== undefined) city.state = state;
  await city.save();
  res.json({ message: 'City updated', city });
}

// PUT /api/admin/users/:id/password  { password? }
// For users who forgot their password and have no email on file (common —
// MithilaVahan is phone-first). Sets a new password and returns it ONCE so the
// admin can pass it to the user (e.g. on WhatsApp). If no password is given, a
// random 8-character one is generated (no look-alike characters).
async function resetUserPassword(req, res) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(400).json({ message: 'Cannot reset an admin password here' });

    let pw = req.body.password && String(req.body.password);
    if (pw && pw.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (!pw) {
      const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const bytes = require('crypto').randomBytes(8);
      pw = Array.from(bytes, (b) => chars[b % chars.length]).join('');
    }
    user.password = pw; // hashed by the model's pre-save hook
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();
    res.json({ message: 'Password reset', phone: user.phone, name: user.name, password: pw });
  } catch (err) {
    console.error('[500] Could not reset password:', err.message);
    res.status(500).json({ message: 'Could not reset password' });
  }
}

// PUT /api/admin/users/:id/suspension  { isSuspended: bool }
async function setSuspension(req, res) {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Cannot suspend an admin' });
  user.isSuspended = !!req.body.isSuspended;
  if (user.isSuspended) user.isOnline = false;
  await user.save();
  res.json({ message: user.isSuspended ? 'User deactivated' : 'User reactivated', user });
}

// GET /api/admin/settings
async function getSettings(req, res) {
  const s = await Settings.getSingleton();
  res.json({
    settings: { commissionPercent: s.commissionPercent, fareGuide: s.fareGuide, updatedAt: s.updatedAt },
  });
}

// PUT /api/admin/settings  { commissionPercent?, fareGuide? }
async function updateSettings(req, res) {
  const { commissionPercent, fareGuide } = req.body;
  const s = await Settings.getSingleton();

  if (commissionPercent != null) {
    if (commissionPercent < 0 || commissionPercent > 100) {
      return res.status(400).json({ message: 'commissionPercent must be between 0 and 100' });
    }
    s.commissionPercent = commissionPercent;
  }

  if (Array.isArray(fareGuide)) {
    // Sanitize each row; numbers can't be negative.
    s.fareGuide = fareGuide.slice(0, 20).map((r) => ({
      label: String(r.label || '').slice(0, 40),
      vehicleType: String(r.vehicleType || 'car').slice(0, 20),
      baseFare: Math.max(0, Number(r.baseFare) || 0),
      perKm: Math.max(0, Number(r.perKm) || 0),
      perDay: Math.max(0, Number(r.perDay) || 0),
    }));
  }

  s.updatedBy = req.user._id;
  await s.save();
  res.json({
    message: 'Settings updated',
    settings: { commissionPercent: s.commissionPercent, fareGuide: s.fareGuide },
  });
}

// GET /api/admin/needs-help — stuck trips, most urgent first (rules: utils/needsHelp.js).
async function needsHelp(req, res) {
  try {
    const now = Date.now();
    // Only recent / active trips can be stuck; keep the scan small.
    const since = new Date(now - 14 * 24 * 60 * 60 * 1000);
    const trips = await Trip.find({
      $or: [
        { status: { $in: ['requested', 'accepted', 'started'] } },
        { status: 'completed', paymentStatus: 'claimed', updatedAt: { $gte: since } },
      ],
    })
      .populate('rider', 'name phone')
      .populate('driver', 'name phone whatsappNumber')
      .populate('vehicle', 'title registrationNumber')
      .lean();
    const items = findNeedsHelp(trips, now).map((i) => ({ ...i, trip: i.trip }));
    res.json({ items, count: items.length });
  } catch (err) {
    console.error('needsHelp error:', err.message);
    res.status(500).json({ message: 'Could not load trips needing help' });
  }
}

// PUT /api/admin/trips/:id/help-ack  { rule, note } — mark a flag as handled.
async function ackNeedsHelp(req, res) {
  const { rule, note } = req.body;
  if (!RULES.some((r) => r.key === rule)) return res.status(400).json({ message: 'Unknown rule' });
  const trip = await Trip.findById(req.params.id);
  if (!trip) return res.status(404).json({ message: 'Trip not found' });
  trip.helpAck = [...(trip.helpAck || []).filter((a) => a.rule !== rule), { rule, note: String(note || '').slice(0, 300) }];
  await trip.save();
  res.json({ message: 'Marked as handled' });
}

// ---- Backups (see utils/backup.js) ----
// GET /api/admin/backups, POST /api/admin/backups/run, GET /api/admin/backups/download?id=
const backup = require('../utils/backup');
async function getBackups(req, res) {
  try { res.json(await backup.backupStatus()); }
  catch (err) { console.error('Backups status error:', err.message); res.status(500).json({ message: 'Error reading backup status' }); }
}
async function runBackupNow(req, res) {
  const r = await backup.runBackup({ trigger: `admin:${req.user._id}` });
  if (r.ok) return res.json({ message: `Backup saved (${Math.round(r.bytes / 1024)} KB).`, run: r });
  res.status(400).json({ message: r.error || 'Backup failed', run: r });
}
function backupDownload(req, res) {
  try { res.json({ url: backup.downloadUrl(String(req.query.id || '')) }); }
  catch (err) { res.status(400).json({ message: err.message }); }
}

// GET /api/admin/deleted-users — accounts deleted by their owners, still inside the 90-day window.
async function listDeletedUsers(req, res) {
  const users = await User.find({ isDeleted: true, anonymizedAt: { $exists: false } })
    .select('name phone role deletedAt').sort({ deletedAt: -1 }).limit(100).lean();
  const { RETENTION_DAYS } = require('../utils/accountDeletion');
  res.json({ users, retentionDays: RETENTION_DAYS });
}
// PUT /api/admin/users/:id/restore — undo a deletion (only before the data is anonymized).
async function restoreUser(req, res) {
  const ok = await require('../utils/accountDeletion').restore(req.params.id);
  if (!ok) return res.status(400).json({ message: 'This account cannot be restored (not deleted, or already anonymized)' });
  res.json({ message: 'Account restored' });
}

// GET /api/admin/trips?search=&status=  — find a trip by rider/driver name or phone, address, or trip id.
async function searchTrips(req, res) {
  const { baseFilter, statusFilter, pageLimit, STATUSES } = require('../utils/tripFilters');
  const filter = baseFilter(req.query);
  const q = String(req.query.search || '').trim().slice(0, 60);
  if (q) {
    const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(esc, 'i');
    const digits = q.replace(/\D/g, '');
    const people = await User.find({
      $or: [{ name: re }, ...(digits.length >= 4 ? [{ phone: new RegExp(digits.slice(-10)) }] : [])],
    }).select('_id').limit(50).lean();
    const ids = people.map((p) => p._id);
    const or = [{ rider: { $in: ids } }, { driver: { $in: ids } }, { 'pickup.address': re }, { 'drop.address': re }, { destination: re }];
    if (/^[0-9a-f]{24}$/i.test(q)) or.push({ _id: q });
    filter.$or = or;
  }
  // Counts per status use every filter except the status itself, so the chips always add up.
  const [trips, grouped] = await Promise.all([
    Trip.find({ ...filter, ...statusFilter(req.query) })
      .populate('rider', 'name phone whatsappNumber')
      .populate('driver', 'name phone whatsappNumber')
      .populate('vehicle', 'type model registrationNumber')
      .sort({ createdAt: -1 }).limit(pageLimit(req.query)).lean(),
    Trip.aggregate([{ $match: filter }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const counts = Object.fromEntries(STATUSES.map((st) => [st, 0]));
  grouped.forEach((g) => { counts[g._id] = g.n; });
  counts.all = Object.values(counts).reduce((x, y) => x + y, 0);
  res.json({ trips, counts });
}

// ---- Cleanup and "add" tools ----
// GET /api/admin/tidy — what the tidy-up WOULD change (nothing is modified).
async function tidyPreview(req, res) {
  res.json({ groups: await require('../utils/tidyOld').preview() });
}
// POST /api/admin/tidy { keys: [...] } — apply the chosen categories.
async function tidyApply(req, res) {
  const tidy = require('../utils/tidyOld');
  const keys = (Array.isArray(req.body.keys) ? req.body.keys : []).filter((k) => tidy.LABELS[k]);
  if (!keys.length) return res.status(400).json({ message: 'Choose at least one item to tidy' });
  const done = await tidy.apply(keys);
  const total = Object.values(done).reduce((a, b) => a + b, 0);
  res.json({ message: total ? `Tidied ${total} item${total === 1 ? '' : 's'}` : 'Nothing needed tidying', done });
}
// GET /api/admin/test-data — accounts and enquiries that look like test data.
async function testDataList(req, res) {
  res.json(await require('../utils/testData').findTestData());
}
// POST /api/admin/test-data/clean { userIds, includeEnquiries } — remove the chosen test data.
async function testDataClean(req, res) {
  const ids = Array.isArray(req.body.userIds) ? req.body.userIds.filter((x) => /^[0-9a-f]{24}$/i.test(String(x))) : [];
  const out = await require('../utils/testData').cleanTestData({ userIds: ids, includeEnquiries: req.body.includeEnquiries !== false });
  res.json({ message: `Removed ${out.users} account(s), ${out.trips} trip(s), ${out.vehicles} vehicle(s), ${out.enquiries} enquiry(ies)`, ...out });
}

// POST /api/admin/bookings — book a ride for someone who phoned in. Creates their rider account if they have none.
async function bookForCaller(req, res) {
  const { formatPhone, isValidIndianPhone } = require('../utils/formatPhone');
  const { phone, name, ...tripBody } = req.body || {};
  if (!phone || !isValidIndianPhone(phone)) return res.status(400).json({ message: 'Enter the caller’s 10-digit mobile number' });
  const formatted = formatPhone(phone);
  let rider = await User.findOne({ phone: formatted });
  let tempPassword = null;
  if (rider) {
    if (rider.role !== 'rider') return res.status(400).json({ message: `That number belongs to a ${rider.role} account. Use a rider’s number.` });
    if (rider.isDeleted || rider.isSuspended) return res.status(400).json({ message: 'That rider’s account is deleted or deactivated' });
  } else {
    if (!name || !String(name).trim()) return res.status(400).json({ message: 'This number has no account yet. Enter the caller’s name to create one.' });
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    tempPassword = Array.from(require('crypto').randomBytes(8), (b) => chars[b % chars.length]).join('');
    let referralCode = 'MV' + Math.random().toString(36).slice(2, 8).toUpperCase();
    while (await User.exists({ referralCode })) referralCode = 'MV' + Math.random().toString(36).slice(2, 8).toUpperCase();
    rider = await User.create({
      name: String(name).trim().slice(0, 80), phone: formatted, password: tempPassword, role: 'rider',
      city: tripBody.city || undefined, referralCode, signupNotifiedAt: new Date(),
    });
  }
  // Reuse the normal booking rules and dispatch, exactly as if the rider had booked.
  const { requestTrip } = require('./tripController');
  const result = await new Promise((resolve) => {
    const r = { code: 200, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    requestTrip({ user: rider, body: tripBody }, r);
  });
  if (result.code >= 400) {
    // Do not leave behind an account whose password nobody saw.
    if (tempPassword) await User.deleteOne({ _id: rider._id });
    return res.status(result.code).json({ message: result.body.message || 'Could not create the booking' });
  }
  const trip = result.body.trip;
  await Trip.updateOne({ _id: trip._id }, { bookedBy: 'admin' }, { timestamps: false });
  if (!tempPassword) {
    Promise.resolve(require('../utils/push').sendPushToUser(rider._id, {
      title: 'Your ride was booked', body: 'MithilaVahan support booked your ride. Open My Trips to follow it.\nहमने आपकी राइड बुक कर दी है।', url: '/trips',
    })).catch(() => {});
  }
  res.status(201).json({
    message: tempPassword ? 'Booked, and a rider account was created' : 'Booked for the existing rider',
    trip, rider: { _id: rider._id, name: rider.name, phone: rider.phone }, newAccount: !!tempPassword, tempPassword,
  });
}

// POST /api/admin/drivers/:id/vehicles — the admin adds a vehicle for a driver; it is approved straight away.
async function addVehicleForDriver(req, res) {
  const driver = await User.findById(req.params.id);
  if (!driver || driver.role !== 'driver' || driver.isDeleted) return res.status(404).json({ message: 'Driver not found' });
  const { type, model, registrationNumber, capacity, city, perKmRate, perDayRate, baseFare, isLuxury } = req.body || {};
  const { VEHICLE_TYPES } = require('../models/Vehicle');
  if (!type || !model || !registrationNumber || !city) return res.status(400).json({ message: 'Type, model, registration number and city are required' });
  { const { findRegClash, CLASH_MESSAGE } = require('../utils/registration'); if (await findRegClash(registrationNumber)) return res.status(400).json({ message: CLASH_MESSAGE }); }
  if (!(VEHICLE_TYPES || []).includes(type)) return res.status(400).json({ message: `Vehicle type must be one of: ${(VEHICLE_TYPES || []).join(', ')}` });
  const vehicle = await Vehicle.create({
    owner: driver._id, type, model: String(model).trim(), registrationNumber: String(registrationNumber).trim(),
    capacity: Number(capacity) || 1, city, perKmRate: Number(perKmRate) || 0, perDayRate: Number(perDayRate) || 0,
    baseFare: Number(baseFare) || 0, isLuxury: !!isLuxury, ...require('../utils/vehicleClass').cleanClass(req.body, type), approvalStatus: 'approved',
  });
  res.status(201).json({ message: `Vehicle added for ${driver.name} and approved`, vehicle });
}

// ---- Delete rows (see utils/adminDelete.js for the rules) ----
const isId = (x) => /^[0-9a-f]{24}$/i.test(String(x));
// POST /api/admin/trips/delete { ids } — delete several trips at once (max 200). Trips with a driver on
// the road (accepted/started) are skipped and reported.
async function deleteTrips(req, res) {
  const { partitionTrips } = require('../utils/adminDelete');
  const Complaint = require('../models/Complaint');
  const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter(isId).slice(0, 200);
  if (!ids.length) return res.status(400).json({ message: 'Choose at least one trip' });
  const trips = await Trip.find({ _id: { $in: ids } }).select('status').lean();
  const { ok, blocked } = partitionTrips(trips);
  if (ok.length) {
    await Trip.deleteMany({ _id: { $in: ok } });
    await Complaint.updateMany({ trip: { $in: ok } }, { $set: { trip: null } });
  }
  const msg = `Deleted ${ok.length} trip${ok.length === 1 ? '' : 's'}` + (blocked.length ? `. ${blocked.length} in progress with a driver were skipped: cancel them first.` : '');
  res.json({ message: msg, deleted: ok.length, skipped: blocked.length });
}
// DELETE /api/admin/enquiries/:id and /api/admin/complaints/:id
async function deleteEnquiry(req, res) {
  const r = await require('../models/Enquiry').deleteOne({ _id: req.params.id });
  if (!r.deletedCount) return res.status(404).json({ message: 'Enquiry not found' });
  res.json({ message: 'Enquiry deleted' });
}
async function deleteComplaint(req, res) {
  const r = await require('../models/Complaint').deleteOne({ _id: req.params.id });
  if (!r.deletedCount) return res.status(404).json({ message: 'Complaint not found' });
  res.json({ message: 'Complaint deleted' });
}
// DELETE /api/admin/users/:id — same as the user deleting their own account: signed out, hidden, details
// removed after 90 days, restorable until then (Deleted accounts tab). Refused while a trip is in progress.
async function deleteUser(req, res) {
  const del = require('../utils/accountDeletion');
  const user = await User.findById(req.params.id);
  if (!user || user.isDeleted) return res.status(404).json({ message: 'Account not found' });
  if (user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deleted here' });
  if (await del.activeTripCount(user) > 0) return res.status(400).json({ message: 'This person has a trip in progress. Cancel or finish it first.' });
  await del.softDelete(user);
  res.json({ message: `${user.name}'s account was deleted. It can be restored from "Deleted accounts" for ${del.RETENTION_DAYS} days.` });
}

module.exports = {
  deleteTrips, deleteEnquiry, deleteComplaint, deleteUser, tidyPreview, tidyApply, testDataList, testDataClean, bookForCaller, addVehicleForDriver, searchTrips, listDeletedUsers, restoreUser, getBackups, runBackupNow, backupDownload, needsHelp, ackNeedsHelp, stats, listDrivers, listRiders, setDriverStatus, listVehicles, setVehicleStatus,
  addCity, updateCity, setSuspension, resetUserPassword, getSettings, updateSettings,
};
