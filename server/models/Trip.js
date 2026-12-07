// Trip model — a ride/rental booking between a rider and a driver.
// Supports these modes:
//   'trip'       = in-city point-to-point (per-km)
//   'hire'       = book for a duration / per day
//   'outstation' = long inter-city journey (per-km, one-way or round-trip)
//   'airport'    = airport transfer (per-km); one end is an airport

const mongoose = require('mongoose');

const TRIP_MODES = ['trip', 'hire', 'outstation', 'airport'];

const TRIP_STATUSES = [
  'requested', // rider created it, waiting for a driver to accept
  'accepted', // a driver accepted; heading to pickup
  'started', // trip in progress
  'completed', // finished
  'cancelled', // cancelled by rider/driver/admin
];

const tripSchema = new mongoose.Schema(
  {
    rider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // Driver + vehicle are set once a driver accepts.
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', default: null },

    city: { type: String, required: true, trim: true, index: true },

    mode: { type: String, enum: TRIP_MODES, default: 'trip' },

    vehicleType: { type: String, required: true }, // requested type (car/tempo/bus/...)

    pickup: {
      address: { type: String, required: true, trim: true },
      coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      mapLink: { type: String, default: '' }, // optional Google Maps link the rider pasted
    },
    drop: {
      address: { type: String, trim: true, default: '' },
      coordinates: { type: [Number], default: [0, 0] },
      mapLink: { type: String, default: '' },
    },

    // For outstation: the destination town/place (free text, e.g. "Patna").
    destination: { type: String, trim: true, default: '' },

    // For outstation: one-way vs round-trip (driver waits & returns).
    tripType: { type: String, enum: ['one-way', 'round-trip'], default: 'one-way' },

    // For airport mode: which way the transfer goes.
    //   'pickup' = from the airport to the rider's location
    //   'drop'   = from the rider's location to the airport
    airportDirection: { type: String, enum: ['pickup', 'drop', ''], default: '' },
    // The airport involved (e.g. "Darbhanga Airport (DBR)").
    airportName: { type: String, trim: true, default: '' },

    // When the rider wants the vehicle (now, or a scheduled time).
    // Outstation trips are almost always scheduled for a future date/time.
    scheduledAt: { type: Date, default: Date.now },

    // For hire mode
    days: { type: Number, default: 1 },

    status: { type: String, enum: TRIP_STATUSES, default: 'requested', index: true },

    // Fare
    estimatedFare: { type: Number, default: 0 },
    finalFare: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 },

    paymentMode: { type: String, enum: ['cash', 'upi'], default: 'cash' },
    // pending  -> not paid yet
    // claimed  -> rider says they've paid (UPI), awaiting driver confirmation
    // paid     -> driver confirmed receipt
    paymentStatus: { type: String, enum: ['pending', 'claimed', 'paid'], default: 'pending' },
    paidAt: { type: Date },

    // Commission snapshot, taken at completion from the platform Settings.
    // Recorded per trip so historical trips keep the rate that applied then,
    // even if the admin changes the platform commission later.
    commissionPercent: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 }, // computed = finalFare * commissionPercent / 100

    notes: { type: String, default: '' },
    cancellationReason: { type: String, default: '' },
    cancelledBy: { type: String, enum: ['rider', 'driver', 'admin', ''], default: '' },
    lateCancel: { type: Boolean, default: false }, // cancelled after a driver accepted
    noShow: { type: Boolean, default: false }, // driver closed it: rider did not show up
    // Drivers who accepted and then dropped out (the request went back to other drivers).
    dropouts: { type: [{ driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, reason: String, at: Date }], default: [] },

    // Timestamps for lifecycle transitions
    acceptedAt: { type: Date },
    startedAt: { type: Date },
    completedAt: { type: Date },

    // Rating (rider rates driver after completion)
    rating: { type: Number, min: 1, max: 5 },
    review: { type: String, default: '' },

    // --- Safety ---
    // Unguessable token for the public "share my trip" page (no login needed).
    // Generated when a driver accepts, so there's a driver+vehicle to show.
    shareToken: { type: String, unique: true, sparse: true, default: undefined },

    // Latest driver location, cached here so the public share page can read it
    // without touching the driver's User record. [lng, lat].
    lastDriverLocation: { type: [Number], default: undefined },
    lastDriverLocationAt: { type: Date },

    // SOS: raised by the rider during an active trip.
    sosRaisedAt: { type: Date },
    sosLocation: { type: [Number], default: undefined }, // [lng, lat] where SOS was pressed
    // Set when the admin assigned the driver (so the history shows who matched the trip).
    assignedBy: { type: String, enum: ['admin', ''], default: '' },
    // Set when the admin booked this trip for a caller (phone booking).
    bookedBy: { type: String, enum: ['admin', ''], default: '' },
    // Once-only markers for automatic reminders/alerts (utils/tripReminders.js, helpAlerts.js).
    reminded: { type: mongoose.Schema.Types.Mixed, default: undefined },
    // Admin acknowledgements of 'needs help' flags (see utils/needsHelp.js).
    helpAck: {
      type: [{ rule: String, at: { type: Date, default: Date.now }, note: { type: String, default: '' }, _id: false }],
      default: undefined,
    },
  },
  { timestamps: true }
);

// Lists drivers and riders open most: open requests in a city (newest first), and a person's own trips.
tripSchema.index({ status: 1, city: 1, createdAt: -1 });
tripSchema.index({ rider: 1, createdAt: -1 });
tripSchema.index({ driver: 1, createdAt: -1 });
tripSchema.index({ 'dropouts.driver': 1 });
module.exports = mongoose.model('Trip', tripSchema);
module.exports.TRIP_STATUSES = TRIP_STATUSES;
module.exports.TRIP_MODES = TRIP_MODES;
