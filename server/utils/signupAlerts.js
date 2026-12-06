// Tells the admin who signed up.
// - New DRIVER: one email right away (each needs approval).
// - New RIDERS: one list a day after 7 PM IST, with who has not booked yet.
// Accounts are marked (signupNotifiedAt) only after the email is accepted, so a
// failed send is retried the next evening. Never throws: must not break sign-up.
const User = require('../models/User');
const Trip = require('../models/Trip');
const { sendEmail, shell, row, SITE } = require('./email');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const to = () => process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
const istTime = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const LOOKBACK_MS = 72 * 60 * 60 * 1000; // a failed send is retried next evening; older accounts are never dumped in one list

function driverEmail(d) {
  return {
    subject: `MithilaVahan: new driver signed up, ${String(d.name || '').slice(0, 60)}`,
    html: shell('New driver to approve',
      row('Name', esc(d.name)) + row('Phone', esc(d.phone)) + row('City', esc(d.city)) + row('Joined', esc(istTime(d.createdAt || Date.now()))) +
      `<p style="color:#4b5563;">They still need to add documents and a vehicle before you can approve them.</p>
       <p><a href="${SITE}/admin">Open Admin &gt; Drivers</a></p>`),
  };
}

// rows: [{ name, phone, createdAt, booked }]
function riderDigestEmail(rows) {
  const notYet = rows.filter((r) => !r.booked).length;
  const tr = rows.map((r) => `<tr>
    <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${esc(r.name)}</td>
    <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${esc(r.phone)}</td>
    <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${esc(istTime(r.createdAt))}</td>
    <td style="padding:6px 8px;border-bottom:1px solid #e5e7eb;">${r.booked ? 'Booked' : 'Not yet'}</td></tr>`).join('');
  return {
    subject: `MithilaVahan: ${rows.length} new rider${rows.length === 1 ? '' : 's'} today${notYet ? ` (${notYet} not booked yet)` : ''}`,
    html: shell('New riders today',
      `<table style="border-collapse:collapse;width:100%;font-size:14px;"><tr style="background:#f3f4f6;text-align:left;"><th style="padding:6px 8px;">Name</th><th style="padding:6px 8px;">Phone</th><th style="padding:6px 8px;">Joined</th><th style="padding:6px 8px;">Booked?</th></tr>${tr}</table>
       ${notYet ? '<p style="color:#4b5563;">"Not yet" riders may need a hand. A quick WhatsApp from you can turn them into a first booking.</p>' : ''}
       <p><a href="${SITE}/admin">Open Admin</a></p>`),
  };
}

// Fire-and-forget from register.
function notifyAdminNewDriver(driver) {
  try {
    if (!to()) return;
    const { subject, html } = driverEmail(driver);
    Promise.resolve(sendEmail({ to: to(), subject, html })).catch(() => {});
  } catch { /* never block sign-up */ }
}

// True once per IST day, after 7 PM IST.
function digestDue(now, lastRunAt) {
  const ist = (d) => new Date(new Date(d).getTime() + 330 * 60000);
  const n = ist(now);
  if (n.getUTCHours() < 19) return false;
  return !lastRunAt || ist(lastRunAt).toISOString().slice(0, 10) !== n.toISOString().slice(0, 10);
}

let lastRunAt = null;
async function runRiderSignupDigest(now = new Date()) {
  if (!to() || !digestDue(now, lastRunAt)) return { skipped: true };
  lastRunAt = now;
  const fresh = await User.find({
    role: 'rider', signupNotifiedAt: { $exists: false },
    createdAt: { $gte: new Date(now.getTime() - LOOKBACK_MS) },
  }).select('name phone createdAt').sort({ createdAt: 1 }).limit(200).lean();
  if (!fresh.length) return { sent: 0 };
  const booked = new Set((await Trip.distinct('rider', { rider: { $in: fresh.map((u) => u._id) } })).map(String));
  const { subject, html } = riderDigestEmail(fresh.map((u) => ({ ...u, booked: booked.has(String(u._id)) })));
  const res = await sendEmail({ to: to(), subject, html });
  if (!res || res.success === false) { lastRunAt = null; return { sent: 0, failed: true }; }
  await User.updateMany({ _id: { $in: fresh.map((u) => u._id) } }, { $set: { signupNotifiedAt: now } });
  return { sent: fresh.length };
}

module.exports = { driverEmail, riderDigestEmail, notifyAdminNewDriver, runRiderSignupDigest, digestDue };
