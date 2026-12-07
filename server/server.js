// MithilaVahan — backend entry point
// Connects MongoDB, mounts routes, starts Express + Socket.io.
require('dotenv').config();
require('express-async-errors'); // a rejected promise in any async handler becomes a 500, not a hung request
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const http = require('http');
const mongoose = require('mongoose');
const { initSocket } = require('./socket');
const { seedCities } = require('./utils/seedCities');
const { bootstrapAdmin } = require('./utils/bootstrapAdmin');

// A stray rejected promise from "best effort" work (email, push) must never
// take the API down for everyone. Log it and carry on.
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason && reason.message ? reason.message : reason);
});
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err && err.message ? err.message : err);
});

const app = express();
const server = http.createServer(app);

// Behind Render's proxy: without this every visitor shares the proxy's IP, so the
// per-IP rate limits below would count ALL users together and lock everyone out.
app.set('trust proxy', 1);

// --- Middleware ---
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // security headers; uploads load cross-origin
// Generous global ceiling (auth routes have their own stricter limiters). Health is exempt for uptime checks.
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
  skip: (req) => req.path === '/api/health',
}));
app.use(cors({ origin: require('./utils/corsOrigins').originCheck(), credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));
// Strip "$" and "." keys so { "phone": { "$gt": "" } } can't become a Mongo operator query.
app.use(mongoSanitize({ replaceWith: '_' }));
// Count 5xx responses; 10+ in 10 minutes emails the admin (utils/healthWatch.js).
app.use(require('./utils/healthWatch').errorWatchMiddleware);
// Serve locally-uploaded files (Cloudinary is preferred in production)
app.use('/uploads', express.static('uploads'));

// --- Routes ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/vehicles', require('./routes/vehicle'));
app.use('/api/trips', require('./routes/trip'));
app.use('/api/cities', require('./routes/city'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/uploads', require('./routes/upload'));
app.use('/api/complaints', require('./routes/complaint'));
app.use('/api/enquiries', require('./routes/enquiry'));
app.use('/api/drivers', require('./routes/driver'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/announcements', require('./routes/announcement'));
app.use('/api/push', require('./routes/push'));
app.use('/api/events', require('./routes/events'));
app.use('/api/places', require('./routes/places'));

// --- Health check ---
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState; // 1 = connected
  res.json({
    status: 'OK',
    service: 'MithilaVahan API',
    database: dbState === 1 ? 'Connected' : 'Disconnected',
    time: new Date().toISOString(),
  });
});

// --- 404 fallback ---
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// --- Central error handler ---
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  // Don't leak internals for 5xx in production.
  const status = err.status || 500;
  const message = status >= 500 && process.env.NODE_ENV === 'production' ? 'Server error' : err.message || 'Server error';
  res.status(status).json({ message });
});

// --- Socket.io (real-time trip requests + status) ---
initSocket(server);

// --- Start ---
const PORT = process.env.PORT || 5000;

// Keep trying every 30 s if the database is unreachable (e.g. Atlas hiccup or
// IP-allow-list problem) instead of exiting. The server stays up and /api/health
// reports "Disconnected" until it connects.
const connectWithRetry = (attempt = 1) =>
  mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 }).catch((err) => {
    console.error(`MongoDB connection error (attempt ${attempt}):`, err.message, '— retrying in 30 s');
    return new Promise((r) => setTimeout(r, 30000)).then(() => connectWithRetry(attempt + 1));
  });

async function start() {
  server.listen(PORT, () => {
    console.log('MithilaVahan Server is running!');
    console.log(`URL: http://localhost:${PORT}`);
  });
  // Email the admin if the database stays disconnected 3+ minutes (and when it is back).
  require('./utils/healthWatch').startDbWatch(() => mongoose.connection.readyState === 1);
  await connectWithRetry();
  console.log('Connected to MongoDB successfully!');
  // One-time-ish setup helpers (idempotent)
  try { await seedCities(); } catch (e) { console.error('[startup] seedCities:', e.message); }
  try { await bootstrapAdmin(); } catch (e) { console.error('[startup] bootstrapAdmin:', e.message); }
  // Automatic nudges (push), admin alerts for stuck trips, and sign-up emails.
  // A running flag stops a slow run from overlapping the next tick.
  const every = (name, ms, fn) => {
    let running = false;
    setInterval(async () => {
      if (running) return;
      running = true;
      try { await fn(); } catch (e) { console.error(`[${name}]`, e.message); } finally { running = false; }
    }, ms);
  };
  every('trip-reminders', 5 * 60 * 1000, () => require('./utils/tripReminders').runTripReminders());
  every('help-alerts', 5 * 60 * 1000, () => require('./utils/helpAlerts').runHelpAlerts());
  every('signup-digest', 10 * 60 * 1000, () => require('./utils/signupAlerts').runRiderSignupDigest());
  // Anonymize accounts deleted more than 90 days ago (privacy policy promise), once a day.
  every('tidy-recent', 10 * 60 * 1000, () => require('./utils/tidyOld').autoExpireRecent());
  every('account-cleanup', 24 * 60 * 60 * 1000, () => require('./utils/accountDeletion').purgeExpiredDeletedAccounts());
  require('./utils/accountDeletion').purgeExpiredDeletedAccounts().catch((e) => console.error('[account-cleanup]', e.message));
  // Nightly encrypted backup (~02:30 IST; checked every 10 min so a restart catches up).
  // Needs BACKUP_KEY + Cloudinary; does nothing until BACKUP_KEY is set. utils/backup.js.
  const { maybeRunNightly } = require('./utils/backup');
  maybeRunNightly();
  setInterval(() => maybeRunNightly(), 10 * 60 * 1000);
}

if (require.main === module) start();

module.exports = app;
