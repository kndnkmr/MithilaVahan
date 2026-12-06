// Finds and removes test data (accounts made while testing, with their trips, complaints and enquiries).
// Only accounts matching the test patterns can be touched, and never an admin; the admin sees the
// list and ticks what to remove. Removal anonymizes the account at once (no 90-day wait), because it
// is not a real person's data.
const User = require('../models/User');
const Trip = require('../models/Trip');
const Vehicle = require('../models/Vehicle');
const Complaint = require('../models/Complaint');
const Enquiry = require('../models/Enquiry');
const PushSubscription = require('../models/PushSubscription');

// "Test Rider", "TEST Alert Check", "Delete Test", and the 97000000xx test phones.
const NAME = /\btest(er)?\b/i;
const PHONE = /^\+919700000\d{3}$/;
const isTestUser = (u) => !!u && u.role !== 'admin' && !u.anonymizedAt && (NAME.test(u.name || '') || PHONE.test(u.phone || ''));
const isTestEnquiry = (e) => !!e && NAME.test(e.name || '');

async function findTestData() {
  const users = await User.find({ role: { $ne: 'admin' }, anonymizedAt: { $exists: false }, $or: [{ name: NAME }, { phone: PHONE }] })
    .select('name phone role isDeleted createdAt').lean();
  const ids = users.map((u) => u._id);
  const [tripCount, vehicleCount, enquiries] = await Promise.all([
    Trip.countDocuments({ $or: [{ rider: { $in: ids } }, { driver: { $in: ids } }] }),
    Vehicle.countDocuments({ owner: { $in: ids } }),
    Enquiry.find({ name: NAME }).select('name type status createdAt').lean(),
  ]);
  return { users, tripCount, vehicleCount, enquiries };
}

// Remove the chosen test users (ids are re-checked against the patterns) and all test enquiries when asked.
async function cleanTestData({ userIds = [], includeEnquiries = true } = {}) {
  const found = await User.find({ _id: { $in: userIds } }).select('name phone role anonymizedAt').lean();
  const ok = found.filter(isTestUser).map((u) => u._id);
  const { anonymize } = require('./accountDeletion');
  const out = { users: 0, trips: 0, vehicles: 0, complaints: 0, enquiries: 0 };
  if (ok.length) {
    // Trips of a test rider are test trips: remove them. Trips where only the driver was a test account
    // belong to a real rider, so they stay (the driver just shows as "Deleted user").
    out.trips = (await Trip.deleteMany({ rider: { $in: ok } })).deletedCount;
    await Trip.updateMany({ driver: { $in: ok }, status: { $in: ['requested', 'accepted', 'started'] } },
      { status: 'cancelled', cancelledBy: 'admin', cancellationReason: 'Driver account removed' });
    out.vehicles = (await Vehicle.deleteMany({ owner: { $in: ok } })).deletedCount;
    out.complaints = (await Complaint.deleteMany({ user: { $in: ok } })).deletedCount;
    await PushSubscription.deleteMany({ user: { $in: ok } });
    await User.updateMany({ _id: { $in: ok } }, { $set: { isDeleted: true, deletedAt: new Date(), isOnline: false } });
    for (const id of ok) { if (await anonymize(id)) out.users += 1; }
  }
  if (includeEnquiries) out.enquiries = (await Enquiry.deleteMany({ name: NAME })).deletedCount;
  return out;
}

module.exports = { isTestUser, isTestEnquiry, findTestData, cleanTestData, NAME, PHONE };
