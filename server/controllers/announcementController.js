// Announcement banners: public read of the live ones, admin CRUD.
const Announcement = require('../models/Announcement');
const { SEVERITIES, AUDIENCES } = Announcement;

// Link must be an in-site path or an https URL (never javascript:, etc.).
function cleanLink(url) {
  const u = String(url || '').trim();
  if (!u) return '';
  if (/^\/(?![/\\])/.test(u) || /^https:\/\/[^\s]+$/i.test(u)) return u;
  return null;
}

// Validates + normalises a request body. Returns { error } or { data }.
function parse(body, partial = false) {
  const data = {};
  const m = body.message || {};
  if (!partial || body.message) {
    if (!String(m.en || '').trim()) return { error: 'English message is required' };
    if (String(m.en).length > 200 || String(m.hi || '').length > 200) return { error: 'Message is too long (max 200 characters)' };
    data.message = { en: String(m.en).trim(), hi: String(m.hi || '').trim() };
  }
  if (body.linkUrl !== undefined) {
    const link = cleanLink(body.linkUrl);
    if (link === null) return { error: 'Link must start with / or https://' };
    data.linkUrl = link;
  }
  if (body.linkLabel) data.linkLabel = { en: String(body.linkLabel.en || '').trim().slice(0, 40), hi: String(body.linkLabel.hi || '').trim().slice(0, 40) };
  if (body.severity !== undefined) {
    if (!SEVERITIES.includes(body.severity)) return { error: 'Invalid severity' };
    data.severity = body.severity;
  }
  if (body.audience !== undefined) {
    if (!AUDIENCES.includes(body.audience)) return { error: 'Invalid audience' };
    data.audience = body.audience;
  }
  if (body.active !== undefined) data.active = !!body.active;
  for (const k of ['startsAt', 'endsAt']) {
    if (body[k] !== undefined) {
      if (!body[k]) data[k] = null;
      else if (Number.isNaN(new Date(body[k]).getTime())) return { error: `Invalid ${k}` };
      else data[k] = new Date(body[k]);
    }
  }
  return { data };
}

// GET /api/announcements  (public) — live ones; the client filters by audience.
async function listLive(req, res) {
  const now = new Date();
  const items = await Announcement.find({
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  }).sort({ createdAt: -1 }).limit(5).lean();
  res.set('Cache-Control', 'public, max-age=60');
  res.json({ announcements: items });
}
// GET /api/admin/announcements
async function listAll(req, res) {
  res.json({ announcements: await Announcement.find().sort({ createdAt: -1 }).limit(100) });
}
// POST /api/admin/announcements
async function create(req, res) {
  const { error, data } = parse(req.body);
  if (error) return res.status(400).json({ message: error });
  res.status(201).json({ announcement: await Announcement.create(data) });
}
// PUT /api/admin/announcements/:id
async function update(req, res) {
  const { error, data } = parse(req.body, true);
  if (error) return res.status(400).json({ message: error });
  const doc = await Announcement.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!doc) return res.status(404).json({ message: 'Announcement not found' });
  res.json({ announcement: doc });
}
// DELETE /api/admin/announcements/:id
async function remove(req, res) {
  const doc = await Announcement.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ message: 'Announcement not found' });
  res.json({ message: 'Deleted' });
}
// Express 4 does not catch rejected promises, so wrap each handler.
const safe = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error('Announcement error:', err.message);
    if (!res.headersSent) res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
module.exports = {
  listLive: safe(listLive), listAll: safe(listAll), create: safe(create),
  update: safe(update), remove: safe(remove), cleanLink,
};
