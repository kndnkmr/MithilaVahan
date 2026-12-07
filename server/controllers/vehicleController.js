// Vehicle listings: drivers create/manage their vehicles; riders browse approved ones.

const Vehicle = require('../models/Vehicle');
const { VEHICLE_TYPES } = require('../models/Vehicle');
const { cleanClass, categoryOf, vehicleEstimate } = require('../utils/vehicleClass');

// POST /api/vehicles  (driver adds a vehicle)
async function createVehicle(req, res) {
  try {
    const {
      type, model, registrationNumber, capacity, city,
      photos, perKmRate, perDayRate, baseFare, supportsTrip, supportsHire, isLuxury,
    } = req.body;

    if (!type || !model || !registrationNumber || !city) {
      return res.status(400).json({ message: 'Type, model, registration number, and city are required' });
    }
    if (!VEHICLE_TYPES.includes(type)) {
      return res.status(400).json({ message: `Vehicle type must be one of: ${VEHICLE_TYPES.join(', ')}` });
    }

    const { findRegClash, CLASH_MESSAGE } = require('../utils/registration');
    if (await findRegClash(registrationNumber)) return res.status(400).json({ message: CLASH_MESSAGE });
    const vehicle = await Vehicle.create({
      owner: req.user._id,
      type,
      model,
      registrationNumber,
      capacity: capacity || 1,
      city,
      photos: Array.isArray(photos) ? photos.slice(0, 6) : [],
      perKmRate: perKmRate || 0,
      perDayRate: perDayRate || 0,
      baseFare: baseFare || 0,
      supportsTrip: supportsTrip !== false,
      supportsHire: supportsHire !== false,
      isLuxury: !!isLuxury,
      ...cleanClass(req.body, type),
      // new listings await admin approval
      approvalStatus: 'pending',
    });

    // Notify the admin by email that a vehicle needs review (best-effort).
    try {
      const { notifyAdminNewVehicle } = require('../utils/email');
      notifyAdminNewVehicle(vehicle, req.user); // fire-and-forget; never blocks the response
    } catch (_) {}

    res.status(201).json({ message: 'Vehicle added — pending admin approval', vehicle });
  } catch (err) {
    console.error('[500] Failed to add vehicle:', err.message);
    res.status(500).json({ message: 'Failed to add vehicle' });
  }
}

// GET /api/vehicles/mine  (driver's own vehicles)
async function myVehicles(req, res) {
  const vehicles = await Vehicle.find({ owner: req.user._id }).sort({ createdAt: -1 });
  res.json({ vehicles });
}

// PUT /api/vehicles/:id  (driver updates own vehicle)
async function updateVehicle(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ message: 'Vehicle not found' });
    if (String(vehicle.owner) !== String(req.user._id) && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not your vehicle' });
    }

    const allowed = ['model', 'capacity', 'city', 'photos', 'perKmRate', 'perDayRate',
      'baseFare', 'supportsTrip', 'supportsHire', 'isActive', 'isLuxury'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) vehicle[key] = req.body[key];
    }
    Object.assign(vehicle, cleanClass(req.body, vehicle.type));
    // Editing a vehicle sends it back for re-approval (owner-edited, not admin).
    if (req.user.role !== 'admin') vehicle.approvalStatus = 'pending';

    await vehicle.save();
    res.json({ message: 'Vehicle updated', vehicle });
  } catch (err) {
    console.error('[500] Failed to update vehicle:', err.message);
    res.status(500).json({ message: 'Failed to update vehicle' });
  }
}

// GET /api/vehicles  (public — riders browse approved, active vehicles)
// Filters: ?city= &type= &luxury=true &category=sedan &feature=decorated &minSeats=6
// Optional trip: ?mode= &km= &tripType= &days= adds an "estimate" to each vehicle. ?sort=price|rating
async function listVehicles(req, res) {
  const q = req.query;
  const filter = { approvalStatus: 'approved', isActive: true };
  if (q.city) filter.city = String(q.city);
  if (q.type) filter.type = String(q.type);
  if (q.luxury === 'true') filter.isLuxury = true;
  if (q.feature) filter.features = String(q.feature);
  if (Number(q.minSeats) > 0) filter.capacity = { $gte: Number(q.minSeats) };
  let vehicles = await Vehicle.find(filter)
    .populate('owner', 'name ratingAvg ratingCount isOnline')
    .sort({ createdAt: -1 });
  let out = vehicles.map((v) => ({ ...v.toObject(), category: categoryOf(v) }));
  // The class is often guessed, so filter after filling it in.
  if (q.category) out = out.filter((v) => v.category === String(q.category));
  const mode = ['trip', 'hire', 'outstation', 'airport'].includes(q.mode) ? q.mode : 'outstation';
  const trip = { mode, km: Number(q.km) || 0, days: Math.max(1, Number(q.days) || 1), tripType: q.tripType === 'round-trip' ? 'round-trip' : 'one-way' };
  if (trip.km > 0 || mode === 'hire') out = out.map((v) => ({ ...v, estimate: vehicleEstimate(v, trip) }));
  if (q.sort === 'price') {
    const mid = (v) => (v.estimate ? (v.estimate.low + v.estimate.high) / 2 : Infinity);
    out.sort((a, b) => mid(a) - mid(b));
  } else if (q.sort === 'rating') {
    out.sort((a, b) => (b.owner?.ratingAvg || 0) - (a.owner?.ratingAvg || 0));
  }
  res.json({ vehicles: out });
}

// GET /api/vehicles/:id  (public — a single approved vehicle for the detail page)
async function getVehicle(req, res) {
  try {
    const vehicle = await Vehicle.findById(req.params.id)
      .populate('owner', 'name ratingAvg ratingCount isOnline');
    if (!vehicle || vehicle.approvalStatus !== 'approved' || !vehicle.isActive) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    res.json({ vehicle: { ...vehicle.toObject(), category: categoryOf(vehicle) } });
  } catch (err) {
    console.error('[500] Failed to load vehicle:', err.message);
    res.status(500).json({ message: 'Failed to load vehicle' });
  }
}

module.exports = { createVehicle, myVehicles, updateVehicle, listVehicles, getVehicle };
