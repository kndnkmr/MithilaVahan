// One registration number = one listed vehicle. "BR06 EB 1116", "br06-eb-1116" and "BR06EB1116" are the same car.
const Vehicle = require('../models/Vehicle');

const normalizeReg = (r) => String(r || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// A database pattern that matches the number however it was typed (spaces, dashes, any case).
function regPattern(r) {
  const chars = normalizeReg(r).split('');
  if (!chars.length) return null;
  return new RegExp(`^[\\s-]*${chars.join('[\\s-]*')}[\\s-]*$`, 'i');
}

// Another vehicle (not rejected) already using this number, or null. `exceptId` skips the vehicle being edited.
async function findRegClash(registrationNumber, exceptId) {
  const re = regPattern(registrationNumber);
  if (!re) return null;
  const q = { registrationNumber: re, approvalStatus: { $ne: 'rejected' } };
  if (exceptId) q._id = { $ne: exceptId };
  return Vehicle.findOne(q).select('_id model owner approvalStatus').lean();
}

const CLASH_MESSAGE = 'A vehicle with this registration number is already listed. If it is yours, edit that one instead. / इस नंबर की गाड़ी पहले से जुड़ी है।';

module.exports = { normalizeReg, regPattern, findRegClash, CLASH_MESSAGE };
