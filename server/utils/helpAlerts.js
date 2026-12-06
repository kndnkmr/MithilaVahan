// Emails the admin once when a trip starts "needing help" (SOS, no driver,
// stuck trip, unconfirmed payment). Uses the same rules as the admin
// "Needs help" tab (utils/needsHelp.js), so there is one definition of "stuck".
// Each (trip, rule) is emailed at most once; flags live in trip.reminded.help_<rule>.
const Trip = require('../models/Trip');
const { findNeedsHelp } = require('./needsHelp');
const { sendEmail, shell, SITE } = require('./email');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Trips that can possibly match a rule (same scan as the admin screen).
async function loadCandidates(now) {
  const since = new Date(now - 14 * 24 * 60 * 60 * 1000);
  return Trip.find({
    $or: [
      { status: { $in: ['requested', 'accepted', 'started'] } },
      { status: 'completed', paymentStatus: 'claimed', updatedAt: { $gte: since } },
    ],
  }).populate('rider', 'name phone').populate('driver', 'name phone').lean();
}

// Pure: which (trip, rule) pairs have not been emailed yet.
function pendingAlerts(items) {
  const out = [];
  for (const { trip, rules } of items) {
    for (const r of rules) {
      if (!trip.reminded || !trip.reminded[`help_${r.key}`]) out.push({ trip, rule: r });
    }
  }
  return out;
}

function buildEmail(alerts) {
  const rows = alerts.map(({ trip, rule }) => `
    <div style="border-left:4px solid ${rule.severity === 'critical' ? '#dc2626' : '#f59e0b'};padding:6px 12px;margin:10px 0;">
      <strong>${esc(rule.label.en)}</strong> (${esc(rule.severity)})<br>
      ${esc(trip.pickup?.address)}${trip.drop?.address ? ' → ' + esc(trip.drop.address) : ''}<br>
      Rider: ${esc(trip.rider?.name)} ${esc(trip.rider?.phone)}<br>
      Driver: ${esc(trip.driver?.name || 'none yet')} ${esc(trip.driver?.phone || '')}<br>
      <em>${esc(rule.hint.en)}</em>
    </div>`).join('');
  const critical = alerts.some((a) => a.rule.severity === 'critical');
  return {
    subject: `MithilaVahan: ${critical ? 'URGENT, ' : ''}${alerts.length} trip${alerts.length === 1 ? '' : 's'} need${alerts.length === 1 ? 's' : ''} help`,
    html: shell('Trips needing help', `${rows}<p><a href="${SITE}/admin">Open Admin &gt; Needs help</a></p>`),
  };
}

async function runHelpAlerts(now = Date.now()) {
  const to = process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) return { skipped: 'no admin email' };
  const alerts = pendingAlerts(findNeedsHelp(await loadCandidates(now), now));
  if (!alerts.length) return { sent: 0 };
  // Claim every flag first so a second process or the next run cannot repeat it.
  const claimed = [];
  for (const a of alerts) {
    const field = `reminded.help_${a.rule.key}`;
    const r = await Trip.updateOne({ _id: a.trip._id, [field]: { $exists: false } }, { $set: { [field]: new Date(now) } }, { timestamps: false });
    if (r.modifiedCount === 1) claimed.push(a);
  }
  if (!claimed.length) return { sent: 0 };
  const { subject, html } = buildEmail(claimed);
  const res = await sendEmail({ to, subject, html });
  if (!res || res.success === false) {
    // Not delivered: release the claims so the next run tries again.
    for (const a of claimed) await Trip.updateOne({ _id: a.trip._id }, { $unset: { [`reminded.help_${a.rule.key}`]: '' } }, { timestamps: false });
    return { sent: 0, failed: true };
  }
  return { sent: claimed.length };
}

module.exports = { runHelpAlerts, pendingAlerts, buildEmail };
