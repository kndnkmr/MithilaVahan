// Tells the admin the moment a visitor or user sends a query: a service enquiry
// (wedding, corporate, tour, other) or a support complaint. Three channels, all free:
//   1. email to ADMIN_NOTIFY_EMAIL or ADMIN_EMAIL (Resend), with call and WhatsApp links
//   2. web push to every admin device that enabled notifications
//   3. a live socket event, so an open admin panel shows a toast and refreshes its counts
// Never throws: an alert failing must not break the visitor's submission.
const User = require('../models/User');
const { sendEmail, shell, row, SITE } = require('./email');
const { sendPushToUser } = require('./push');
const { emitToUser } = require('../socket');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tenDigits = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const to = () => process.env.ADMIN_NOTIFY_EMAIL || process.env.ADMIN_EMAIL;
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };

// ---- pure builders (unit-tested) ----
function contactButtons(name, phone, topic) {
  const d = tenDigits(phone);
  if (d.length !== 10) return '';
  const wa = `https://wa.me/91${d}?text=${encodeURIComponent(`Hi ${name}, this is MithilaVahan about your ${topic}.`)}`;
  return `<p style="margin:14px 0 0;">
    <a href="tel:+91${d}" style="background:#c9611b;color:#fff;padding:9px 16px;border-radius:8px;text-decoration:none;font-weight:bold;margin-right:8px;">Call ${esc(d)}</a>
    <a href="${wa}" style="background:#25D366;color:#fff;padding:9px 16px;border-radius:8px;text-decoration:none;font-weight:bold;">WhatsApp</a></p>`;
}

function enquiryEmail(e) {
  const type = e.type || 'other';
  return {
    subject: `MithilaVahan: new ${type} enquiry from ${clip(e.name, 40)}`,
    html: shell(`New ${esc(type)} enquiry`,
      row('Name', esc(e.name)) + row('Phone', esc(e.phone)) + row('City', esc(e.city)) +
      row('When', esc(e.date)) + row('Vehicle', esc(e.vehicleType)) +
      `<p style="background:#f9fafb;border-radius:8px;padding:12px;color:#374151;white-space:pre-wrap;">${esc(e.details)}</p>` +
      contactButtons(e.name, e.phone, `${type} enquiry`) +
      `<p style="margin-top:14px;"><a href="${SITE}/admin">Open Admin &gt; Enquiries</a></p>`),
    push: { title: `New ${type} enquiry`, body: `${clip(e.name, 30)}${e.city ? ` · ${clip(e.city, 20)}` : ''}: ${clip(e.details, 80)}` },
  };
}

function complaintEmail(c, user) {
  const who = user ? `${user.name} (${user.role})` : 'a user';
  return {
    subject: `MithilaVahan: new complaint, ${clip(c.subject, 60)}`,
    html: shell('New support complaint',
      row('From', esc(who)) + row('Phone', esc(user && user.phone)) + row('Subject', esc(c.subject)) +
      `<p style="background:#f9fafb;border-radius:8px;padding:12px;color:#374151;white-space:pre-wrap;">${esc(c.message)}</p>` +
      contactButtons((user && user.name) || '', user && user.phone, 'complaint') +
      `<p style="margin-top:14px;"><a href="${SITE}/admin">Open Admin &gt; Complaints</a></p>`),
    push: { title: 'New support complaint', body: `${clip(user && user.name, 30)}: ${clip(c.subject, 80)}` },
  };
}

// ---- delivery ----
async function adminIds() {
  const admins = await User.find({ role: 'admin', isSuspended: { $ne: true } }).select('_id').lean();
  return admins.map((a) => a._id);
}

async function deliver(built, kind) {
  try {
    const recipient = to();
    if (recipient) await sendEmail({ to: recipient, subject: built.subject, html: built.html });
    for (const id of await adminIds()) {
      emitToUser(String(id), 'admin:query', { kind, title: built.push.title, body: built.push.body });
      Promise.resolve(sendPushToUser(id, { ...built.push, url: '/admin' })).catch(() => {});
    }
  } catch (err) {
    console.error('[query-alert]', err.message);
  }
}

const notifyAdminEnquiry = (enquiry) => deliver(enquiryEmail(enquiry), 'enquiry');
const notifyAdminComplaint = (complaint, user) => deliver(complaintEmail(complaint, user), 'complaint');

module.exports = { enquiryEmail, complaintEmail, contactButtons, notifyAdminEnquiry, notifyAdminComplaint };
