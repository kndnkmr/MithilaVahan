// Admin extras: edit a vehicle, look up a person, edit a driver's profile on their behalf, and the booking funnel.
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Trip = require('../models/Trip');
const DailyCount = require('../models/DailyCount');
const { pickVehicleEdits, pickProfileEdits } = require('../utils/adminEdits');
const funnel = require('../utils/funnel');

const SAFE_USER = '-password -resetPasswordToken -resetPasswordExpire';
const escapeRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// PUT /api/admin/vehicles/:id  (does not change the approval status)
async function editVehicle(req, res) {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
  const { updates, error } = pickVehicleEdits(req.body, vehicle);
  if (error) return res.status(400).json({ message: error });
  if (updates.registrationNumber && updates.registrationNumber !== vehicle.registrationNumber) {
    const clash = await Vehicle.exists({ registrationNumber: updates.registrationNumber, _id: { $ne: vehicle._id } });
    if (clash) return res.status(400).json({ message: 'Another vehicle already has this registration number' });
  }
  Object.assign(vehicle, updates);
  await vehicle.save();
  await vehicle.populate('owner', 'name phone');
  res.json({ message: 'Vehicle updated', vehicle });
}

// GET /api/admin/users/search?q=  (name, phone, email or city; newest first; at most 20)
async function searchUsers(req, res) {
  const q = String(req.query.q || '').trim().slice(0, 60);
  if (q.length < 2) return res.json({ users: [] });
  const re = new RegExp(escapeRe(q), 'i');
  const digits = q.replace(/\D/g, '');
  const or = [{ name: re }, { email: re }, { city: re }];
  if (digits.length >= 3) or.push({ phone: new RegExp(escapeRe(digits.slice(-10))) });
  const users = await User.find({ $or: or }).select('name phone email role city driverStatus isSuspended isDeleted createdAt')
    .sort({ createdAt: -1 }).limit(20).lean();
  res.json({ users });
}

// GET /api/admin/users/:id  (one person with their recent activity)
async function userOverview(req, res) {
  const user = await User.findById(req.params.id).select(SAFE_USER).lean();
  if (!user) return res.status(404).json({ message: 'User not found' });
  const Enquiry = require('../models/Enquiry');
  const Complaint = require('../models/Complaint');
  const tripFilter = user.role === 'driver' ? { driver: user._id } : { rider: user._id };
  const [trips, tripCount, vehicles, enquiries, complaints] = await Promise.all([
    Trip.find(tripFilter).sort({ createdAt: -1 }).limit(15)
      .select('status mode vehicleType city pickup.address drop.address destination estimatedFare finalFare scheduledAt createdAt').lean(),
    Trip.countDocuments(tripFilter),
    user.role === 'driver' ? Vehicle.find({ owner: user._id }).select('type model registrationNumber city approvalStatus isActive').lean() : [],
    Enquiry.find({ $or: [{ user: user._id }, { phone: user.phone }] }).sort({ createdAt: -1 }).limit(5).select('type status details createdAt').lean(),
    Complaint.find({ user: user._id }).sort({ createdAt: -1 }).limit(5).select('subject status createdAt').lean(),
  ]);
  // Reliability over the last 30 days: late cancels, drop-outs (drivers) and no-shows (riders).
  const since = new Date(Date.now() - 30 * 86400000);
  const [lateCancels, dropouts, noShows] = await Promise.all([
    Trip.countDocuments({ ...tripFilter, lateCancel: true, cancelledBy: user.role, updatedAt: { $gte: since } }),
    user.role === 'driver' ? Trip.countDocuments({ dropouts: { $elemMatch: { driver: user._id, at: { $gte: since } } } }) : 0,
    user.role === 'rider' ? Trip.countDocuments({ rider: user._id, noShow: true, updatedAt: { $gte: since } }) : 0,
  ]);
  res.json({ user, trips, tripCount, vehicles, enquiries, complaints, reliability: { lateCancels, dropouts, noShows } });
}

// PUT /api/admin/users/:id/profile  { name, city, whatsappNumber, upiId, upiNumber }
async function editProfile(req, res) {
  const user = await User.findById(req.params.id);
  if (!user || user.isDeleted) return res.status(404).json({ message: 'User not found' });
  if (user.role === 'admin' && String(user._id) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Another admin\'s profile cannot be edited here' });
  }
  const { updates, error } = pickProfileEdits(req.body);
  if (error) return res.status(400).json({ message: error });
  Object.assign(user, updates);
  await user.save();
  res.json({ message: 'Profile updated', user: await User.findById(user._id).select(SAFE_USER).lean() });
}

// GET /api/admin/funnel?days=7
async function getFunnel(req, res) {
  const days = [1, 7, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
  const from = funnel.sinceDay(days);
  const since = funnel.dayStart(from);
  const [rows, trips, signups] = await Promise.all([
    DailyCount.find({ day: { $gte: from } }).select('name count').lean(),
    Trip.countDocuments({ createdAt: { $gte: since } }),
    User.countDocuments({ createdAt: { $gte: since }, role: { $ne: 'admin' } }),
  ]);
  res.json({ days, from, ...funnel.summarize(rows, { trips, signups }) });
}

// POST /api/events  { name }  (public, anonymous; unknown names are ignored)
async function recordEvent(req, res) {
  const name = req.body && req.body.name;
  if (typeof name === 'string' && funnel.isEvent(name)) {
    try {
      await DailyCount.updateOne({ day: funnel.dayKey(), name }, { $inc: { count: 1 } }, { upsert: true });
    } catch (_) { /* counting must never break the page */ }
  }
  res.status(204).end();
}

module.exports = { editVehicle, searchUsers, userOverview, editProfile, getFunnel, recordEvent };
