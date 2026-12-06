// "Needs help" rules — which trips are stuck and need an admin's attention.
// Each rule is a small declarative entry. To add a new kind of problem, add one
// object to RULES (and nothing else): the API, admin screen and badge count all
// read this list. Rules are plain functions of (trip, now) so they are easy to test.
const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// Tune the thresholds here.
const THRESHOLDS = {
  noDriverAfter: 10 * MIN, // requested, nobody accepted
  notStartedAfter: 45 * MIN, // driver accepted but trip not started, past pickup time
  longRunningAfter: 12 * HOUR, // started and still not completed
  paymentClaimedAfter: 24 * HOUR, // rider says paid, driver has not confirmed
};

const ms = (d) => (d ? new Date(d).getTime() : 0);
const active = (t) => t.status === 'accepted' || t.status === 'started';

const RULES = [
  {
    key: 'sos', severity: 'critical',
    label: { en: 'SOS raised', hi: 'SOS दबाया गया' },
    hint: { en: 'Call the rider and driver now.', hi: 'तुरंत यात्री और ड्राइवर को कॉल करें।' },
    test: (t) => active(t) && !!t.sosRaisedAt,
    since: (t) => ms(t.sosRaisedAt),
  },
  {
    key: 'no_driver', severity: 'high',
    label: { en: 'No driver accepted', hi: 'कोई ड्राइवर नहीं मिला' },
    hint: { en: 'Find a driver manually or call the rider.', hi: 'ड्राइवर ढूँढें या यात्री को कॉल करें।' },
    // A booking scheduled well in the future is not stuck yet.
    test: (t, now) => t.status === 'requested'
      && now - ms(t.createdAt) > THRESHOLDS.noDriverAfter
      && ms(t.scheduledAt) - now < 2 * HOUR,
    since: (t) => ms(t.createdAt),
  },
  {
    key: 'not_started', severity: 'high',
    label: { en: 'Accepted, not started', hi: 'स्वीकार हुई, शुरू नहीं हुई' },
    hint: { en: 'Pickup time has passed. Check with the driver.', hi: 'पिकअप का समय निकल गया। ड्राइवर से पूछें।' },
    test: (t, now) => t.status === 'accepted'
      && now - Math.max(ms(t.scheduledAt), ms(t.acceptedAt)) > THRESHOLDS.notStartedAfter,
    since: (t) => Math.max(ms(t.scheduledAt), ms(t.acceptedAt)),
  },
  {
    key: 'long_running', severity: 'medium',
    label: { en: 'Trip running very long', hi: 'ट्रिप बहुत देर से चल रही है' },
    hint: { en: 'The driver may have forgotten to complete it.', hi: 'हो सकता है ड्राइवर ट्रिप पूरी करना भूल गया हो।' },
    test: (t, now) => t.status === 'started' && now - ms(t.startedAt) > THRESHOLDS.longRunningAfter,
    since: (t) => ms(t.startedAt),
  },
  {
    key: 'payment_unconfirmed', severity: 'medium',
    label: { en: 'Payment not confirmed', hi: 'भुगतान की पुष्टि नहीं' },
    hint: { en: 'Rider says paid; driver has not confirmed.', hi: 'यात्री ने भुगतान बताया, ड्राइवर ने पुष्टि नहीं की।' },
    test: (t, now) => t.status === 'completed' && t.paymentStatus === 'claimed'
      && now - ms(t.updatedAt) > THRESHOLDS.paymentClaimedAfter,
    since: (t) => ms(t.updatedAt),
  },
];

const SEVERITY_ORDER = { critical: 0, high: 1, medium: 2 };

// Returns the rules a trip currently matches, skipping ones an admin has already
// acknowledged for this trip (trip.helpAck = [{ rule, at, note }]).
function matchRules(trip, now = Date.now()) {
  const acked = new Set((trip.helpAck || []).map((a) => a.rule));
  return RULES.filter((r) => !acked.has(r.key) && r.test(trip, now));
}

// trips -> [{ trip, rules: [rule meta], severity, since }], most urgent first.
function findNeedsHelp(trips, now = Date.now()) {
  const out = [];
  for (const trip of trips) {
    const rules = matchRules(trip, now);
    if (!rules.length) continue;
    const top = rules.slice().sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity])[0];
    out.push({
      trip,
      rules: rules.map(({ key, label, hint, severity }) => ({ key, label, hint, severity })),
      severity: top.severity,
      since: Math.min(...rules.map((r) => r.since(trip))),
    });
  }
  return out.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.since - b.since);
}

module.exports = { RULES, THRESHOLDS, matchRules, findNeedsHelp };
