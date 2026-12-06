// Account deletion with a 90-day retention window.
//
// 1. The user deletes their account (DELETE /api/auth/me, needs their password).
//    It is soft-deleted at once: they are signed out everywhere, cannot log in,
//    go offline, their vehicles are hidden and their push devices are removed.
//    Nothing is erased yet, so an admin can restore a mistaken deletion.
// 2. After RETENTION_DAYS a daily job anonymizes the account: name, phone, email,
//    UPI details, documents, emergency contact and vehicle photos are removed.
//    Trip records stay (the privacy policy says trips are kept for safety and
//    operations); they show "Deleted user" instead of the person.
const crypto = require('crypto');
const User = require('../models/User');
const Trip = require('../models/Trip');
const Vehicle = require('../models/Vehicle');
const PushSubscription = require('../models/PushSubscription');

const RETENTION_DAYS = 90;
const DAY = 24 * 60 * 60 * 1000;
const DELETED_NAME = 'Deleted user';
// A trip in one of these states involves other people, so deletion waits until it ends.
const BLOCKING_TRIP_STATUSES = ['requested', 'accepted', 'started'];

// Pure: what anonymizing an account changes. No original value is kept anywhere.
function anonymizePatch(userId) {
  const id = String(userId);
  return {
    set: {
      name: DELETED_NAME,
      phone: `deleted-${id}`, // phone is required and unique, so use a per-account placeholder
      city: '',
      whatsappNumber: '', upiId: '', upiNumber: '', qrImage: '',
      'documents.drivingLicense': '', 'documents.rcBook': '', 'documents.insurance': '',
      emergencyContactName: '', emergencyContactPhone: '',
      referredBy: '', isOnline: false,
      anonymizedAt: new Date(),
    },
    unset: { email: '', referralCode: '', resetPasswordToken: '', resetPasswordExpire: '' },
  };
}

// Pure: is a soft-deleted account due for anonymization?
function isPurgeDue(user, now = Date.now()) {
  if (!user || !user.isDeleted || !user.deletedAt || user.anonymizedAt) return false;
  return now - new Date(user.deletedAt).getTime() >= RETENTION_DAYS * DAY;
}

// Does this user have a trip that is still in progress?
async function activeTripCount(user) {
  const q = user.role === 'driver'
    ? { driver: user._id, status: { $in: ['accepted', 'started'] } }
    : { rider: user._id, status: { $in: BLOCKING_TRIP_STATUSES } };
  return Trip.countDocuments(q);
}

// Soft-delete. Caller has already checked the password and the active-trip rule.
async function softDelete(user) {
  await User.updateOne({ _id: user._id }, {
    $set: { isDeleted: true, deletedAt: new Date(), isOnline: false, passwordChangedAt: new Date() },
  });
  await Promise.all([
    PushSubscription.deleteMany({ user: user._id }),
    Vehicle.updateMany({ owner: user._id }, { $set: { isActive: false } }),
  ]);
}

// Anonymize one account now (used by the daily job, and when someone re-registers with the same number).
async function anonymize(userId) {
  const { set, unset } = anonymizePatch(userId);
  // New random password so the old one can never work, even if the account were restored by mistake.
  const doc = await User.findById(userId);
  if (!doc) return false;
  doc.password = crypto.randomBytes(24).toString('hex');
  await doc.save({ validateBeforeSave: false }); // hashes it and sets passwordChangedAt
  await User.updateOne({ _id: userId }, { $set: set, $unset: unset });
  await Vehicle.updateMany({ owner: userId }, { $set: { photos: [], registrationNumber: 'REMOVED', isActive: false } });
  await PushSubscription.deleteMany({ user: userId });
  return true;
}

// Daily job: anonymize accounts past the retention window.
async function purgeExpiredDeletedAccounts(now = Date.now()) {
  const cutoff = new Date(now - RETENTION_DAYS * DAY);
  const due = await User.find({ isDeleted: true, deletedAt: { $lte: cutoff }, anonymizedAt: { $exists: false } })
    .select('_id').limit(200).lean();
  let n = 0;
  for (const u of due) { if (await anonymize(u._id)) n += 1; }
  if (n) console.log(`[account-cleanup] anonymized ${n} account(s) past ${RETENTION_DAYS} days`);
  return n;
}

// Admin: put a deleted (not yet anonymized) account back.
async function restore(userId) {
  const u = await User.findById(userId).select('isDeleted anonymizedAt');
  if (!u || !u.isDeleted || u.anonymizedAt) return false;
  await User.updateOne({ _id: userId }, { $set: { isDeleted: false }, $unset: { deletedAt: '' } });
  await Vehicle.updateMany({ owner: userId }, { $set: { isActive: true } });
  return true;
}

module.exports = {
  RETENTION_DAYS, DELETED_NAME, BLOCKING_TRIP_STATUSES,
  anonymizePatch, isPurgeDue, activeTripCount, softDelete, anonymize, purgeExpiredDeletedAccounts, restore,
};
