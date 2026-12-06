// Site-wide announcement banner, managed by admins. Bilingual, optionally
// scheduled and targeted at one audience. Several can exist; the newest
// active, in-window ones that match the viewer are shown.
const mongoose = require('mongoose');
const SEVERITIES = ['info', 'success', 'warning'];
const AUDIENCES = ['all', 'guest', 'rider', 'driver'];
const bi = { en: { type: String, trim: true, default: '' }, hi: { type: String, trim: true, default: '' } };
const announcementSchema = new mongoose.Schema(
  {
    message: { ...bi }, // hi falls back to en when empty
    linkUrl: { type: String, trim: true, default: '' }, // in-site path or https URL
    linkLabel: { ...bi },
    severity: { type: String, enum: SEVERITIES, default: 'info' },
    audience: { type: String, enum: AUDIENCES, default: 'all' },
    active: { type: Boolean, default: true },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null },
  },
  { timestamps: true }
);
module.exports = mongoose.model('Announcement', announcementSchema);
module.exports.SEVERITIES = SEVERITIES;
module.exports.AUDIENCES = AUDIENCES;
