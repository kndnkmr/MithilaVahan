// Tidy-up rules for old data nobody closed. Same idea as Promedicoz "Tidy old appointments":
// rules are plain functions (unit-tested), the admin sees a PREVIEW first, and nothing changes
// until they confirm. The older backlog is closed silently (no push about months-old requests).
// Recent lapses (3 to 14 days) are expired automatically every 10 minutes and the rider is told once.
const Trip = require('../models/Trip');
const Enquiry = require('../models/Enquiry');
const { sendPushToUser } = require('./push');

const DAY = 24 * 60 * 60 * 1000;
const ms = (d) => (d ? new Date(d).getTime() : 0);
const GRACE = { requested: 3 * DAY, accepted: 3 * DAY, started: 2 * DAY };
const AUTO_WINDOW = 14 * DAY; // the 10-minute job only handles lapses younger than this
const OLD_ENQUIRY = 30 * DAY; // an open enquiry nobody touched for this long is closed
const PURGE_ENQUIRY = 90 * DAY; // a closed enquiry this old is deleted (it holds a name and phone)

// The moment a trip "should have happened": its scheduled time (or when it was created).
const dueAt = (t) => ms(t.scheduledAt) || ms(t.createdAt);

// Pure: what should happen to this trip? 'expire_request' | 'close_accepted' | 'close_started' | null
function tripAction(t, now = Date.now()) {
  if (!t) return null;
  if (t.status === 'requested' && now - dueAt(t) >= GRACE.requested) return 'expire_request';
  if (t.status === 'accepted' && now - dueAt(t) >= GRACE.accepted) return 'close_accepted';
  if (t.status === 'started' && now - (ms(t.startedAt) || dueAt(t)) >= GRACE.started) return 'close_started';
  return null;
}
const TRIP_UPDATE = {
  expire_request: { reason: 'Expired: no driver accepted in time' },
  close_accepted: { reason: 'Closed by MithilaVahan: the trip was never started' },
  close_started: { reason: 'Closed by MithilaVahan: the trip was never completed in the app' },
};
const LABELS = {
  expire_request: 'Ride requests nobody accepted, 3+ days past their time',
  close_accepted: 'Accepted trips that never started, 3+ days past their time',
  close_started: 'Started trips never completed, 2+ days old',
  close_enquiries: 'Open enquiries older than 30 days (will be closed)',
  purge_enquiries: 'Closed enquiries older than 90 days (will be deleted)',
};

// Pure: enquiry rules
const enquiryAction = (e, now = Date.now()) => {
  if (e.status === 'closed') return now - ms(e.updatedAt || e.createdAt) >= PURGE_ENQUIRY ? 'purge_enquiries' : null;
  return now - ms(e.createdAt) >= OLD_ENQUIRY ? 'close_enquiries' : null;
};

async function candidates(now) {
  const [trips, enquiries] = await Promise.all([
    Trip.find({ status: { $in: ['requested', 'accepted', 'started'] } })
      .populate('rider', 'name phone').populate('driver', 'name phone').lean(),
    Enquiry.find({}).select('type name phone status createdAt updatedAt').lean(),
  ]);
  return { trips, enquiries };
}

// What would change. Nothing is modified.
async function preview(now = Date.now()) {
  const { trips, enquiries } = await candidates(now);
  const groups = {};
  const add = (key, item) => { (groups[key] = groups[key] || []).push(item); };
  for (const t of trips) {
    const a = tripAction(t, now);
    if (a) add(a, { id: String(t._id), text: `${t.pickup?.address || ''}${t.drop?.address ? ' → ' + t.drop.address : t.destination ? ' → ' + t.destination : ''}`, who: t.rider?.name, when: dueAt(t) });
  }
  for (const e of enquiries) {
    const a = enquiryAction(e, now);
    if (a) add(a, { id: String(e._id), text: `${e.type} enquiry`, who: e.name, when: ms(e.createdAt) });
  }
  return Object.entries(groups).map(([key, items]) => ({ key, label: LABELS[key], count: items.length, sample: items.slice(0, 5) }));
}

// Apply the chosen categories. Backlog is silent; the rider is only told for lapses younger than AUTO_WINDOW.
// Pure: is this lapse young enough for the automatic job (older backlog waits for the admin's confirm)?
const isRecentLapse = (t, now = Date.now()) => now - dueAt(t) <= AUTO_WINDOW;

async function apply(keys, now = Date.now(), { notify = false, onlyRecent = false } = {}) {
  const { trips, enquiries } = await candidates(now);
  const done = {};
  for (const t of trips) {
    const a = tripAction(t, now);
    if (!a || !keys.includes(a)) continue;
    if (onlyRecent && !isRecentLapse(t, now)) continue;
    const res = await Trip.updateOne(
      { _id: t._id, status: t.status },
      { status: 'cancelled', cancelledBy: 'admin', cancellationReason: TRIP_UPDATE[a].reason }
    );
    if (res.modifiedCount === 1) {
      done[a] = (done[a] || 0) + 1;
      if (notify && a === 'expire_request' && now - dueAt(t) <= AUTO_WINDOW && t.rider) {
        Promise.resolve(sendPushToUser(t.rider._id || t.rider, {
          title: 'Your ride request expired',
          body: 'No driver accepted it in time. Tap to book again.\nकिसी ड्राइवर ने समय पर स्वीकार नहीं किया। दोबारा बुक करें।',
          url: '/book',
        })).catch(() => {});
      }
    }
  }
  for (const e of enquiries) {
    const a = enquiryAction(e, now);
    if (!a || !keys.includes(a)) continue;
    if (a === 'purge_enquiries') { await Enquiry.deleteOne({ _id: e._id, status: 'closed' }); }
    else { await Enquiry.updateOne({ _id: e._id }, { status: 'closed' }); }
    done[a] = (done[a] || 0) + 1;
  }
  return done;
}

// Every 10 minutes: expire recent unanswered requests (3 to 14 days past their time) and tell the rider once.
async function autoExpireRecent(now = Date.now()) {
  return apply(['expire_request'], now, { notify: true, onlyRecent: true });
}

module.exports = { isRecentLapse, tripAction, enquiryAction, preview, apply, autoExpireRecent, LABELS, GRACE, AUTO_WINDOW, OLD_ENQUIRY, PURGE_ENQUIRY };
