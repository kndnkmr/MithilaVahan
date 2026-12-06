// Automatic trip nudges. Each reminder is one entry in REMINDERS (who, when,
// what to say). To add one, add an object: the runner, once-only guarantee and
// scheduling need no change. Pushes are free web push (no SMS cost) and are
// bilingual (English, then Hindi). Driver messages never name the rider.
//
// Once-only: before sending, the runner atomically sets trip.reminded.<key>.
// If that update changed nothing, someone else already sent it, so it skips.
const Trip = require('../models/Trip');
const { sendPushToUser } = require('./push');

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const ms = (d) => (d ? new Date(d).getTime() : 0);
const bi = (en, hi) => `${en}\n${hi}`;
const place = (t) => String(t.pickup?.address || '').slice(0, 60);
const when = (t) => new Date(t.scheduledAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
// Booked ahead: the driver accepted well before pickup time (otherwise the
// "Driver assigned" push just sent already covers it).
const bookedAhead = (t) => ms(t.scheduledAt) - ms(t.acceptedAt) > 90 * MIN;

const REMINDERS = [
  {
    key: 'pickup_rider', to: 'rider',
    candidates: (now) => ({ status: 'accepted', scheduledAt: { $gt: new Date(now), $lte: new Date(now + HOUR) } }),
    test: (t, now) => t.status === 'accepted' && bookedAhead(t) && ms(t.scheduledAt) > now && ms(t.scheduledAt) - now <= HOUR,
    message: (t) => ({
      title: 'Your pickup is in about an hour',
      body: bi(`${t.driver?.name || 'Your driver'} will pick you up at ${when(t)}. Keep your phone handy.`,
        `${t.driver?.name || 'आपका ड्राइवर'} ${when(t)} पर आपको लेने आएगा। फ़ोन पास रखें।`),
    }),
  },
  {
    key: 'pickup_driver', to: 'driver',
    candidates: (now) => ({ status: 'accepted', scheduledAt: { $gt: new Date(now), $lte: new Date(now + HOUR) } }),
    test: (t, now) => t.status === 'accepted' && bookedAhead(t) && ms(t.scheduledAt) > now && ms(t.scheduledAt) - now <= HOUR,
    message: (t) => ({
      title: 'Pickup in about an hour',
      body: bi(`Pickup at ${place(t)} around ${when(t)}. Please be on time.`,
        `${place(t)} से लगभग ${when(t)} पर पिकअप है। कृपया समय पर पहुँचें।`),
    }),
  },
  {
    key: 'driver_start', to: 'driver',
    candidates: (now) => ({ status: 'accepted', scheduledAt: { $lt: new Date(now - 15 * MIN), $gte: new Date(now - 3 * HOUR) } }),
    test: (t, now) => t.status === 'accepted' && now - Math.max(ms(t.scheduledAt), ms(t.acceptedAt)) > 15 * MIN,
    message: () => ({
      title: 'Has the trip started?',
      body: bi('The pickup time has passed. Start the trip in the app, or call the rider.',
        'पिकअप का समय निकल गया। ऐप में ट्रिप शुरू करें या यात्री को कॉल करें।'),
    }),
  },
  {
    key: 'no_driver', to: 'rider',
    candidates: (now) => ({ status: 'requested', createdAt: { $lt: new Date(now - 10 * MIN), $gte: new Date(now - 6 * HOUR) } }),
    test: (t, now) => t.status === 'requested' && now - ms(t.createdAt) > 10 * MIN && ms(t.scheduledAt) - now < 2 * HOUR,
    message: () => ({
      title: 'Still finding you a driver',
      body: bi('No driver has accepted yet. Our team has been told. You can also call or WhatsApp us from the Support page.',
        'अभी तक किसी ड्राइवर ने स्वीकार नहीं किया। हमारी टीम को बता दिया गया है। आप Support पेज से कॉल या WhatsApp भी कर सकते हैं।'),
    }),
  },
  {
    key: 'payment_confirm', to: 'driver',
    candidates: (now) => ({ status: 'completed', paymentStatus: 'claimed', updatedAt: { $lt: new Date(now - 3 * HOUR), $gte: new Date(now - 14 * DAY) } }),
    test: (t, now) => t.status === 'completed' && t.paymentStatus === 'claimed' && now - ms(t.updatedAt) > 3 * HOUR,
    message: (t) => ({
      title: 'Confirm your payment',
      body: bi(`The rider says they paid${t.finalFare ? ` ₹${t.finalFare}` : ''}. Please confirm in the app.`,
        `यात्री ने${t.finalFare ? ` ₹${t.finalFare}` : ''} भुगतान बताया है। कृपया ऐप में पुष्टि करें।`),
    }),
  },
  {
    key: 'rate_request', to: 'rider',
    candidates: (now) => ({ status: 'completed', rating: { $exists: false }, completedAt: { $lt: new Date(now - 2 * HOUR), $gte: new Date(now - 3 * DAY) } }),
    test: (t, now) => t.status === 'completed' && !t.rating && now - ms(t.completedAt) > 2 * HOUR && now - ms(t.completedAt) < 3 * DAY,
    message: (t) => ({
      title: 'How was your ride?',
      body: bi(`Rate ${t.driver?.name || 'your driver'}. It takes 5 seconds and helps other riders.`,
        `${t.driver?.name || 'अपने ड्राइवर'} को रेटिंग दें। 5 सेकंड लगते हैं और दूसरे यात्रियों की मदद होती है।`),
    }),
  },
];

const recipientId = (t, to) => {
  const u = to === 'rider' ? t.rider : t.driver;
  return u && (u._id || u);
};

// Runs every few minutes from server.js. Returns how many were sent per key.
async function runTripReminders(now = Date.now()) {
  const sent = {};
  for (const r of REMINDERS) {
    try {
      const trips = await Trip.find({ ...r.candidates(now), [`reminded.${r.key}`]: { $exists: false } })
        .populate('driver', 'name').limit(200).lean();
      for (const t of trips) {
        if (!r.test(t, now)) continue;
        const uid = recipientId(t, r.to);
        if (!uid) continue;
        // Claim first: only the process that flips the flag sends.
        const claim = await Trip.updateOne({ _id: t._id, [`reminded.${r.key}`]: { $exists: false } }, { $set: { [`reminded.${r.key}`]: new Date(now) } }, { timestamps: false });
        if (claim.modifiedCount !== 1) continue;
        const m = r.message(t);
        Promise.resolve(sendPushToUser(uid, { title: m.title, body: m.body, url: '/trips' })).catch(() => {});
        sent[r.key] = (sent[r.key] || 0) + 1;
      }
    } catch (err) {
      console.error(`[trip-reminders] ${r.key}:`, err.message);
    }
  }
  return sent;
}

module.exports = { REMINDERS, runTripReminders };
