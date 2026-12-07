// Trip lifecycle: rider requests -> driver accepts -> started -> completed.
// Real-time updates via Socket.io; free phone alerts via Web Push.

const Trip = require('../models/Trip');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const crypto = require('crypto');
const Settings = require('../models/Settings');
const { estimateFare } = require('../utils/fare');
const { emitNewTripToCity, emitToUser } = require('../socket');
const { sendPushToUser } = require('../utils/push');
const { findNearestDrivers } = require('../utils/dispatch');
const { forDrivers, isReservedAgainst, reservedMinutesLeft, RESERVE_MS } = require('../utils/tripPrivacy');

// Populate helper so both parties always get readable data.
// The driver's upiId/qrImage are included so a UPI rider can see how to pay.
const POPULATE = [
  { path: 'rider', select: 'name phone whatsappNumber' },
  { path: 'driver', select: 'name phone whatsappNumber ratingAvg ratingCount upiId upiNumber qrImage' },
  { path: 'vehicle', select: 'type model registrationNumber capacity photos owner' },
];

// POST /api/trips  (rider requests a trip)
async function requestTrip(req, res) {
  try {
    const {
      city, mode, vehicleType, pickup, drop, destination, tripType,
      scheduledAt, days, distanceKm, paymentMode, notes, vehicleId,
      airportDirection, airportName,
    } = req.body;

    if (!city || !vehicleType || !pickup?.address) {
      return res.status(400).json({ message: 'City, vehicle type, and pickup address are required' });
    }

    // One account cannot flood drivers: a few waiting requests, and a daily cap.
    const { checkTripLimits } = require('../utils/tripLimits');
    const [waiting, last24h] = await Promise.all([
      Trip.countDocuments({ rider: req.user._id, status: 'requested' }),
      Trip.countDocuments({ rider: req.user._id, createdAt: { $gte: new Date(Date.now() - 24 * 3600 * 1000) } }),
    ]);
    const limitMsg = checkTripLimits({ waiting, last24h });
    if (limitMsg) return res.status(429).json({ message: limitMsg });
    // Normalize the mode to one the schema allows.
    const safeMode = ['hire', 'outstation', 'airport'].includes(mode) ? mode : 'trip';

    // Outstation trips need a destination.
    if (safeMode === 'outstation' && !destination) {
      return res.status(400).json({ message: 'Destination is required for an outstation trip' });
    }

    // Airport transfers need a direction + a drop (the non-airport end lives in
    // pickup/drop, but we still want to know which way it goes).
    const safeAirportDir = airportDirection === 'pickup' ? 'pickup' : airportDirection === 'drop' ? 'drop' : '';
    if (safeMode === 'airport' && !safeAirportDir) {
      return res.status(400).json({ message: 'Airport transfer needs a direction (pickup or drop)' });
    }

    const safeTripType = tripType === 'round-trip' ? 'round-trip' : 'one-way';

    // Optional: rider requested a specific vehicle. Estimate fare from it if given.
    let vehicle = null;
    if (vehicleId) {
      vehicle = await Vehicle.findById(vehicleId);
    }

    const estimatedFare = vehicle
      ? estimateFare({ mode: safeMode, vehicle, distanceKm, days, tripType: safeTripType })
      : 0;

    const trip = await Trip.create({
      rider: req.user._id,
      city,
      mode: safeMode,
      vehicleType,
      vehicle: vehicle ? vehicle._id : null,
      pickup: {
        address: pickup.address,
        coordinates: pickup.coordinates || [0, 0],
        mapLink: pickup.mapLink || '',
      },
      drop: drop
        ? { address: drop.address || '', coordinates: drop.coordinates || [0, 0], mapLink: drop.mapLink || '' }
        : undefined,
      destination: safeMode === 'outstation' ? destination : '',
      tripType: safeMode === 'outstation' ? safeTripType : 'one-way',
      airportDirection: safeMode === 'airport' ? safeAirportDir : '',
      airportName: safeMode === 'airport' ? (airportName || '') : '',
      scheduledAt: scheduledAt || Date.now(),
      days: days || 1,
      distanceKm: distanceKm || 0,
      estimatedFare,
      paymentMode: paymentMode === 'upi' ? 'upi' : 'cash',
      notes: notes || '',
      status: 'requested',
    });

    const populated = await Trip.findById(trip._id).populate(POPULATE);

    // --- Dispatch ---
    // 1) City-wide broadcast: any online driver in the city sees it in their
    //    available list (this is the reliable fallback + keeps the list fresh).
    // A request that names one vehicle is held for its owner for 15 minutes, then opened to everyone.
    const held = !!vehicle;
    if (!held) emitNewTripToCity(city, forDrivers(populated));

    // 2) Nearest-driver targeting: if we have real pickup coordinates, find the
    //    closest online approved drivers and give them a direct, prioritized
    //    ping (socket event + Web Push) so the nearest driver reacts first.
    //    If there are no coords, this is a no-op and the broadcast alone applies.
    let notified = 0;
    let nearestIds = [];
    try {
      const nearest = held ? [] : await findNearestDrivers({
        city,
        coordinates: trip.pickup?.coordinates,
      });
      nearestIds = nearest.map((d) => d._id);
      for (const driver of nearest) {
        emitToUser(String(driver._id), 'trip:nearby', forDrivers(populated));
        sendPushToUser(driver._id, {
          title: 'New trip request nearby',
          body: `${vehicleType} pickup at ${trip.pickup.address}. Tap to accept.`,
        });
        notified += 1;
      }
    } catch (err) {
      // Dispatch is best-effort — never fail the booking if geo lookup errors.
      console.error('Nearest-driver dispatch failed:', err.message);
    }

    // Tell the admin, the chosen vehicle's owner, and matching online drivers (push, even if their app is closed).
    require('../utils/tripAlerts').notifyNewTrip({ trip: populated, rider: req.user, vehicle, nearestIds, held }).catch(() => {});
    if (held) setTimeout(() => require('../utils/tripAlerts').releaseHeldTrip(trip._id).catch(() => {}), RESERVE_MS + 2000).unref();
    res.status(201).json({
      message: 'Trip requested — finding a driver',
      trip: populated,
      nearbyDriversNotified: notified,
    });
  } catch (err) {
    console.error('[500] Failed to request trip:', err.message);
    res.status(500).json({ message: 'Failed to request trip' });
  }
}

// GET /api/trips/available  (driver sees open requests in their city)
async function availableTrips(req, res) {
  if (req.user.driverStatus !== 'approved') {
    return res.status(403).json({ message: 'Your driver account is pending approval' });
  }
  // Offline drivers don't receive requests — being offline should genuinely
  // mean "off duty", so we return an empty list rather than stale requests.
  if (!req.user.isOnline) {
    return res.json({ trips: [] });
  }
  // Only show requests for vehicle types this driver can serve (if they have no approved vehicle yet, show all).
  const myTypes = await Vehicle.distinct('type', { owner: req.user._id, approvalStatus: 'approved', isActive: true });
  const filter = { status: 'requested', city: req.user.city };
  if (myTypes.length) filter.vehicleType = { $in: myTypes };
  const found = await Trip.find(filter).populate(POPULATE).sort({ createdAt: -1 }).limit(100);
  // Hide requests held for another vehicle's owner, and the rider's phone number until the trip is accepted.
  const trips = found.filter((t) => !isReservedAgainst(t, req.user._id)).map(forDrivers);
  res.json({ trips });
}

// GET /api/trips/mine  (rider or driver — their own trips)
async function myTrips(req, res) {
  const key = req.user.role === 'driver' ? 'driver' : 'rider';
  // The latest 100 is plenty for the app; older trips stay in the database.
  const trips = await Trip.find({ [key]: req.user._id })
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .limit(100);
  res.json({ trips });
}

// PUT /api/trips/:id/accept  (driver accepts a request)
async function acceptTrip(req, res) {
  try {
    if (req.user.driverStatus !== 'approved') {
      return res.status(403).json({ message: 'Your driver account is pending approval' });
    }
    // Must be online to accept — prevents an off-duty driver grabbing a trip
    // from a stale list.
    if (!req.user.isOnline) {
      return res.status(403).json({ message: 'Go online before accepting a trip' });
    }

    const { vehicleId } = req.body;
    const vehicle = vehicleId ? await Vehicle.findById(vehicleId) : null;
    if (vehicleId && (!vehicle || String(vehicle.owner) !== String(req.user._id))) {
      return res.status(400).json({ message: 'Invalid vehicle selection' });
    }
    const asked = await Trip.findById(req.params.id).populate('vehicle', 'owner');
    if (asked && asked.status === 'requested' && isReservedAgainst(asked, req.user._id)) {
      return res.status(409).json({ message: `The rider chose another driver's vehicle. It opens to everyone in about ${reservedMinutesLeft(asked)} min.` });
    }

    // Atomic claim: only succeeds if still 'requested' (prevents two drivers grabbing it).
    // Also mint a share token now so the rider can share a live trip link.
    const shareToken = crypto.randomBytes(12).toString('hex');
    const trip = await Trip.findOneAndUpdate(
      { _id: req.params.id, status: 'requested' },
      {
        driver: req.user._id,
        vehicle: vehicle ? vehicle._id : undefined,
        status: 'accepted',
        acceptedAt: new Date(),
        shareToken,
      },
      { new: true }
    ).populate(POPULATE);

    if (!trip) {
      return res.status(409).json({ message: 'This trip was already taken or cancelled' });
    }

    // Tell the rider a driver accepted.
    emitToUser(String(trip.rider._id), 'trip:updated', trip);
    sendPushToUser(trip.rider._id, {
      title: 'Driver assigned!',
      body: `${req.user.name} is on the way for your ${trip.vehicleType} trip.`,
    });

    res.json({ message: 'Trip accepted', trip });
  } catch (err) {
    console.error('[500] Failed to accept trip:', err.message);
    res.status(500).json({ message: 'Failed to accept trip' });
  }
}

// PUT /api/trips/:id/status  (driver moves accepted -> started -> completed)
async function updateStatus(req, res) {
  try {
    const { status, finalFare } = req.body;
    const trip = await Trip.findById(req.params.id).populate(POPULATE);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    if (!trip.driver || String(trip.driver._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your trip' });
    }

    // Enforce a valid forward transition.
    const valid = {
      accepted: 'started',
      started: 'completed',
    };
    if (valid[trip.status] !== status) {
      return res.status(400).json({ message: `Cannot move from ${trip.status} to ${status}` });
    }

    trip.status = status;
    if (status === 'started') trip.startedAt = new Date();
    if (status === 'completed') {
      trip.completedAt = new Date();
      trip.finalFare = finalFare != null ? finalFare : trip.estimatedFare;

      // Snapshot the platform commission that applies right now, so this trip
      // keeps its rate even if the admin changes it later. Default 0 = free.
      const settings = await Settings.getSingleton();
      trip.commissionPercent = settings.commissionPercent;
      trip.platformFee = Math.round((trip.finalFare * settings.commissionPercent) / 100);
    }
    await trip.save();

    emitToUser(String(trip.rider._id), 'trip:updated', trip);
    sendPushToUser(trip.rider._id, {
      title: status === 'started' ? 'Trip started' : 'Trip completed',
      body: status === 'started'
        ? 'Your trip is underway. Have a safe ride!'
        : `Trip complete. Fare: ₹${trip.finalFare}.`,
    });

    res.json({ message: `Trip ${status}`, trip });
  } catch (err) {
    console.error('[500] Failed to update trip:', err.message);
    res.status(500).json({ message: 'Failed to update trip' });
  }
}

// PUT /api/trips/:id/cancel  { reason }  (rider, driver or admin; rules in utils/cancelRules.js)
async function cancelTrip(req, res) {
  try {
    const trip = await Trip.findById(req.params.id).populate(POPULATE);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    const isRider = String(trip.rider._id) === String(req.user._id);
    const isDriver = trip.driver && String(trip.driver._id) === String(req.user._id);
    if (!isRider && !isDriver && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not your trip' });
    }
    const actor = req.user.role === 'admin' ? 'admin' : isRider ? 'rider' : 'driver';
    const reason = String((req.body && req.body.reason) || '').trim().slice(0, 300);
    const { decideCancel } = require('../utils/cancelRules');
    const decision = decideCancel({ trip, actor, reason });
    if (decision.action === 'refuse') return res.status(400).json({ message: decision.message });
    const alerts = require('../utils/tripAlerts');

    if (decision.action === 'reopen') {
      // The driver drops out; the rider keeps the booking and other drivers are told.
      const droppedId = trip.driver._id;
      const updated = await Trip.findOneAndUpdate(
        { _id: trip._id, status: 'accepted', driver: droppedId },
        { $set: { status: 'requested', driver: null, vehicle: null, acceptedAt: null }, $push: { dropouts: { driver: droppedId, reason, at: new Date() } } },
        { new: true }
      ).populate(POPULATE);
      if (!updated) return res.status(409).json({ message: 'This trip changed. Please refresh.' });
      emitToUser(String(updated.rider._id), 'trip:updated', updated);
      sendPushToUser(updated.rider._id, {
        title: 'Finding you another driver / दूसरा ड्राइवर ढूँढ रहे हैं',
        body: `Your driver had to drop out (${reason.slice(0, 60)}). Your booking is still on and other drivers have been told.`,
        url: '/trips',
      });
      alerts.reopenAfterDropout(updated, droppedId).catch(() => {});
      alerts.checkDriverDropouts(droppedId, req.user.name).catch(() => {});
      return res.json({ message: 'You are off this trip. The rider keeps the booking and other drivers have been told.', trip: forDrivers(updated), reopened: true });
    }

    trip.status = 'cancelled';
    trip.cancellationReason = decision.noShow ? 'Rider did not show up' : reason;
    trip.cancelledBy = actor;
    trip.lateCancel = !!decision.late;
    trip.noShow = !!decision.noShow;
    await trip.save();
    // Notify the other party. When an admin cancels, both rider and driver are told.
    const notifyIds = actor === 'admin'
      ? [trip.rider._id, trip.driver && trip.driver._id]
      : [isRider ? trip.driver && trip.driver._id : trip.rider._id];
    for (const notifyUserId of notifyIds.filter(Boolean)) {
      emitToUser(String(notifyUserId), 'trip:updated', trip);
      sendPushToUser(notifyUserId, {
        title: 'Trip cancelled',
        body: `The ${trip.vehicleType} trip was cancelled${actor === 'admin' ? ' by MithilaVahan support' : ''}${trip.cancellationReason ? `: ${trip.cancellationReason.slice(0, 80)}` : '.'}`,
      });
    }
    if (decision.alertAdmin) alerts.notifyAdminStartedCancel(trip, actor).catch(() => {});
    res.json({ message: 'Trip cancelled', trip });
  } catch (err) {
    console.error('[500] Failed to cancel trip:', err.message);
    res.status(500).json({ message: 'Failed to cancel trip' });
  }
}

// PUT /api/trips/:id/rate  (rider rates driver after completion)
async function rateTrip(req, res) {
  try {
    const { rating, review } = req.body;
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be 1-5' });
    }
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.rider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your trip' });
    }
    if (trip.status !== 'completed') {
      return res.status(400).json({ message: 'You can only rate a completed trip' });
    }
    if (trip.rating) {
      return res.status(400).json({ message: 'Trip already rated' });
    }

    trip.rating = rating;
    trip.review = review || '';
    await trip.save();

    // Update the driver's aggregate rating.
    if (trip.driver) {
      const driver = await User.findById(trip.driver);
      if (driver) {
        const total = driver.ratingAvg * driver.ratingCount + rating;
        driver.ratingCount += 1;
        driver.ratingAvg = Math.round((total / driver.ratingCount) * 10) / 10;
        await driver.save();
      }
    }

    res.json({ message: 'Thanks for rating!', trip });
  } catch (err) {
    console.error('[500] Failed to rate trip:', err.message);
    res.status(500).json({ message: 'Failed to rate trip' });
  }
}

// PUT /api/trips/:id/claim-paid  (rider marks that they've paid via UPI)
// Money is direct rider->driver; this just records the rider's claim and
// pings the driver to confirm receipt.
async function claimPaid(req, res) {
  try {
    const trip = await Trip.findById(req.params.id).populate(POPULATE);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.rider._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your trip' });
    }
    if (trip.status !== 'completed') {
      return res.status(400).json({ message: 'You can confirm payment once the trip is completed' });
    }
    if (trip.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already confirmed' });
    }

    trip.paymentStatus = 'claimed';
    await trip.save();

    if (trip.driver) {
      emitToUser(String(trip.driver._id), 'trip:updated', trip);
      sendPushToUser(trip.driver._id, {
        title: 'Payment marked as sent',
        body: `${trip.rider.name} says they paid ₹${trip.finalFare}. Confirm when received.`,
      });
    }

    res.json({ message: 'Marked as paid — waiting for driver to confirm', trip });
  } catch (err) {
    console.error('[500] Failed to update payment:', err.message);
    res.status(500).json({ message: 'Failed to update payment' });
  }
}

// PUT /api/trips/:id/confirm-payment  (driver confirms they received the money)
async function confirmPayment(req, res) {
  try {
    const trip = await Trip.findById(req.params.id).populate(POPULATE);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (!trip.driver || String(trip.driver._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your trip' });
    }
    if (trip.status !== 'completed') {
      return res.status(400).json({ message: 'Trip is not completed yet' });
    }

    trip.paymentStatus = 'paid';
    trip.paidAt = new Date();
    await trip.save();

    emitToUser(String(trip.rider._id), 'trip:updated', trip);
    sendPushToUser(trip.rider._id, {
      title: 'Payment confirmed',
      body: `Your driver confirmed receiving ₹${trip.finalFare}. Thank you!`,
    });

    res.json({ message: 'Payment confirmed', trip });
  } catch (err) {
    console.error('[500] Failed to confirm payment:', err.message);
    res.status(500).json({ message: 'Failed to confirm payment' });
  }
}

// GET /api/trips/share/:token  (PUBLIC — no auth)
// Returns a deliberately MINIMAL, safe payload for the shareable trip page.
// Never includes phone numbers, exact rider identity, or payment info.
async function sharedTrip(req, res) {
  try {
    const trip = await Trip.findOne({ shareToken: req.params.token })
      .populate('driver', 'name ratingAvg')
      .populate('vehicle', 'type model registrationNumber');
    if (!trip) return res.status(404).json({ message: 'Trip not found' });

    // Only expose live location while the trip is actually in progress.
    const active = ['accepted', 'started'].includes(trip.status);

    res.json({
      trip: {
        status: trip.status,
        vehicleType: trip.vehicleType,
        mode: trip.mode,
        destination: trip.mode === 'outstation' ? trip.destination : '',
        pickup: trip.pickup?.address || '',
        // driver first name only — enough for reassurance, not full identity
        driverName: trip.driver ? String(trip.driver.name).split(' ')[0] : '',
        driverRating: trip.driver?.ratingAvg || 0,
        vehicle: trip.vehicle
          ? { model: trip.vehicle.model, plate: trip.vehicle.registrationNumber, type: trip.vehicle.type }
          : null,
        driverLocation: active ? trip.lastDriverLocation || null : null,
        pickupCoordinates:
          trip.pickup?.coordinates &&
          !(trip.pickup.coordinates[0] === 0 && trip.pickup.coordinates[1] === 0)
            ? trip.pickup.coordinates
            : null,
        sosActive: !!trip.sosRaisedAt,
      },
    });
  } catch (err) {
    console.error('[500] Failed to load shared trip:', err.message);
    res.status(500).json({ message: 'Failed to load shared trip' });
  }
}

// PUT /api/trips/:id/sos  (rider raises an SOS during an active trip)
async function raiseSos(req, res) {
  try {
    const { lng, lat } = req.body;
    const trip = await Trip.findById(req.params.id).populate(POPULATE);
    if (!trip) return res.status(404).json({ message: 'Trip not found' });
    if (String(trip.rider._id) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not your trip' });
    }
    if (!['accepted', 'started'].includes(trip.status)) {
      return res.status(400).json({ message: 'SOS is only available during an active trip' });
    }

    trip.sosRaisedAt = new Date();
    if (Number.isFinite(lng) && Number.isFinite(lat)) trip.sosLocation = [lng, lat];
    await trip.save();

    // Flag every admin (in-app + push) so the platform can act.
    const admins = await User.find({ role: 'admin' }).select('_id');
    for (const a of admins) {
      emitToUser(String(a._id), 'trip:sos', {
        tripId: String(trip._id),
        riderName: trip.rider.name,
        city: trip.city,
      });
      sendPushToUser(a._id, {
        title: '🚨 SOS raised',
        body: `${trip.rider.name} raised an SOS on a ${trip.vehicleType} trip in ${trip.city}.`,
      });
    }

    res.json({ message: 'SOS raised', shareToken: trip.shareToken });
  } catch (err) {
    console.error('[500] Failed to raise SOS:', err.message);
    res.status(500).json({ message: 'Failed to raise SOS' });
  }
}

// GET /api/drivers/:id/reviews  (PUBLIC) — a driver's recent ratings/reviews.
// Powers the trust display when a rider is deciding.
async function driverReviews(req, res) {
  try {
    const driver = await User.findById(req.params.id).select('name ratingAvg ratingCount role');
    if (!driver || driver.role !== 'driver') {
      return res.status(404).json({ message: 'Driver not found' });
    }
    const trips = await Trip.find({ driver: driver._id, rating: { $gte: 1 } })
      .select('rating review completedAt')
      .sort({ completedAt: -1 })
      .limit(10);

    res.json({
      driver: {
        name: String(driver.name).split(' ')[0], // first name only for privacy
        ratingAvg: driver.ratingAvg,
        ratingCount: driver.ratingCount,
      },
      reviews: trips
        .filter((t) => t.review) // only ones with text
        .map((t) => ({ rating: t.rating, review: t.review, at: t.completedAt })),
    });
  } catch (err) {
    console.error('[500] Failed to load reviews:', err.message);
    res.status(500).json({ message: 'Failed to load reviews' });
  }
}

// GET /api/drivers/:id/profile  (PUBLIC) — privacy-safe public driver profile
// for a trust page: first name, rating, trips completed, their vehicles, and
// recent reviews. No phone/email/exact identity.
const profileSeen = new Map(); // who opened which profile recently (in memory is enough for a throttle)
async function driverProfile(req, res) {
  try {
    const driver = await User.findById(req.params.id)
      .select('name ratingAvg ratingCount role city createdAt driverStatus isSuspended isDeleted');
    if (!driver || driver.role !== 'driver' || driver.isSuspended || driver.isDeleted) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // The page asks to be counted (?count=1) only when the viewer is not the driver. One count per visitor per 30 min.
    if (req.query.count === '1') {
      const { shouldCountView, bumpViews } = require('../utils/profileViews');
      if (shouldCountView(profileSeen, req.ip, String(driver._id))) {
        const fresh = await User.findById(driver._id).select('profileViews');
        await User.updateOne({ _id: driver._id }, { $set: { profileViews: bumpViews(fresh?.profileViews) } });
      }
    }
    const Vehicle = require('../models/Vehicle');
    const [completed, trips, vehicles] = await Promise.all([
      Trip.countDocuments({ driver: driver._id, status: 'completed' }),
      Trip.find({ driver: driver._id, rating: { $gte: 1 }, review: { $ne: '' } })
        .select('rating review completedAt')
        .sort({ completedAt: -1 })
        .limit(10),
      Vehicle.find({ owner: driver._id, approvalStatus: 'approved', isActive: true })
        .select('type model capacity photos isLuxury city'),
    ]);

    res.json({
      driver: {
        name: String(driver.name).split(' ')[0], // first name only
        ratingAvg: driver.ratingAvg,
        ratingCount: driver.ratingCount,
        tripsCompleted: completed,
        city: driver.city,
        memberSince: driver.createdAt,
        verified: driver.driverStatus === 'approved',
      },
      vehicles,
      reviews: trips.map((t) => ({ rating: t.rating, review: t.review, at: t.completedAt })),
    });
  } catch (err) {
    console.error('[500] Failed to load driver profile:', err.message);
    res.status(500).json({ message: 'Failed to load driver profile' });
  }
}

// GET /api/trips/reviews  (PUBLIC) — recent rated trips across the platform,
// used for the testimonials section. Privacy-safe: rider first name only, plus
// a short route label for context. Only returns trips that have review TEXT.
async function recentReviews(req, res) {
  try {
    const trips = await Trip.find({ rating: { $gte: 4 }, review: { $ne: '' } })
      .select('rating review completedAt rider mode destination city vehicleType')
      .populate('rider', 'name')
      .sort({ completedAt: -1 })
      .limit(12);

    const routeLabel = (t) => {
      if (t.mode === 'outstation' && t.destination) return `Darbhanga → ${t.destination}`;
      if (t.mode === 'airport') return 'Airport transfer';
      if (t.mode === 'hire') return 'Full-day hire';
      return `${t.city || 'Local'} ride`;
    };

    const reviews = trips
      .filter((t) => t.review && t.review.trim())
      .map((t) => ({
        rating: t.rating,
        review: t.review,
        name: t.rider?.name ? String(t.rider.name).split(' ')[0] : 'A rider',
        route: routeLabel(t),
        vehicleType: t.vehicleType,
        at: t.completedAt,
      }));

    res.json({ reviews });
  } catch (err) {
    console.error('[500] Failed to load reviews:', err.message);
    res.status(500).json({ message: 'Failed to load reviews' });
  }
}

// ---- Admin trip desk ----
// GET /api/admin/trips/:id/candidates — drivers the admin can assign to this trip: approved, active,
// in the trip's city, with a matching approved vehicle. Online drivers first.
async function adminCandidates(req, res) {
  const trip = await Trip.findById(req.params.id).select('city vehicleType status driver');
  if (!trip) return res.status(404).json({ message: 'Trip not found' });
  const drivers = await User.find({
    role: 'driver', driverStatus: 'approved', isSuspended: false, isDeleted: { $ne: true }, city: trip.city,
  }).select('name phone whatsappNumber isOnline ratingAvg ratingCount').lean();
  const vehicles = await Vehicle.find({
    owner: { $in: drivers.map((d) => d._id) }, approvalStatus: 'approved', isActive: true,
  }).select('owner type model registrationNumber').lean();
  const out = drivers.map((d) => ({
    ...d,
    vehicles: vehicles.filter((v) => String(v.owner) === String(d._id)),
  }));
  // A matching vehicle type first, then online first.
  const fits = (d) => d.vehicles.some((v) => v.type === trip.vehicleType);
  out.sort((a, b) => (fits(b) - fits(a)) || ((b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0)));
  res.json({ drivers: out, vehicleType: trip.vehicleType });
}

// PUT /api/admin/trips/:id/assign  { driverId, vehicleId? } — match a requested (or accepted) trip to a driver.
async function adminAssign(req, res) {
  const { driverId, vehicleId } = req.body || {};
  const driver = await User.findById(driverId);
  if (!driver || driver.role !== 'driver' || driver.driverStatus !== 'approved' || driver.isSuspended || driver.isDeleted) {
    return res.status(400).json({ message: 'Pick an approved, active driver' });
  }
  let vehicle = null;
  if (vehicleId) {
    vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle || String(vehicle.owner) !== String(driver._id) || vehicle.approvalStatus !== 'approved' || !vehicle.isActive) {
      return res.status(400).json({ message: 'That vehicle does not belong to this driver or is not approved' });
    }
  }
  const before = await Trip.findOne({ _id: req.params.id, status: { $in: ['requested', 'accepted'] } }).select('driver status shareToken');
  if (!before) return res.status(409).json({ message: 'This trip is no longer waiting for a driver' });
  const trip = await Trip.findOneAndUpdate(
    { _id: req.params.id, status: { $in: ['requested', 'accepted'] } },
    {
      driver: driver._id, vehicle: vehicle ? vehicle._id : undefined, status: 'accepted', acceptedAt: new Date(),
      assignedBy: 'admin', shareToken: before.shareToken || crypto.randomBytes(12).toString('hex'),
      $unset: { 'reminded.driver_start': '', 'reminded.pickup_driver': '', 'reminded.pickup_rider': '' },
    },
    { new: true }
  ).populate(POPULATE);
  if (!trip) return res.status(409).json({ message: 'This trip is no longer waiting for a driver' });
  // Tell everyone involved (a replaced driver too).
  const when = new Date(trip.scheduledAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  emitToUser(String(trip.rider._id), 'trip:updated', trip);
  emitToUser(String(driver._id), 'trip:updated', trip);
  sendPushToUser(trip.rider._id, { title: 'Driver assigned!', body: `${driver.name} will take your ${trip.vehicleType} trip.\n${driver.name} आपकी ट्रिप के लिए असाइन हुए।` });
  sendPushToUser(driver._id, { title: 'New trip assigned to you', body: `Pickup at ${String(trip.pickup?.address || '').slice(0, 60)} (${when}). Open the app for details.\nआपको नई ट्रिप मिली है।` });
  if (before.status === 'accepted' && before.driver && String(before.driver) !== String(driver._id)) {
    emitToUser(String(before.driver), 'trip:updated', trip);
    sendPushToUser(before.driver, { title: 'Trip reassigned', body: 'MithilaVahan support gave this trip to another driver.' });
  }
  res.json({ message: `Assigned to ${driver.name}`, trip });
}

module.exports = {
  adminCandidates, adminAssign, requestTrip, availableTrips, myTrips, acceptTrip, updateStatus, cancelTrip, rateTrip,
  claimPaid, confirmPayment, sharedTrip, raiseSos, driverReviews, recentReviews, driverProfile,
};
