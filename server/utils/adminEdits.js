// Admin edits to a vehicle or a driver's profile: validate and keep only the fields that may change.
// Each function returns { updates } or { error }.
const { cleanClass } = require('./vehicleClass');
const { formatPhone, isValidIndianPhone } = require('./formatPhone');

const str = (v, min, max) => {
  const s = String(v ?? '').trim();
  return s.length >= min && s.length <= max ? s : null;
};
const num = (v, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : null;
};

function pickVehicleEdits(body = {}, vehicle) {
  const u = {};
  const bad = (field) => ({ error: `Check the ${field}` });
  if (body.model !== undefined) { const v = str(body.model, 2, 80); if (v === null) return bad('model'); u.model = v; }
  if (body.registrationNumber !== undefined) {
    const v = str(body.registrationNumber, 4, 20); if (v === null) return bad('registration number');
    u.registrationNumber = v.toUpperCase();
  }
  if (body.city !== undefined) { const v = str(body.city, 2, 60); if (v === null) return bad('city'); u.city = v; }
  if (body.capacity !== undefined) {
    const v = num(body.capacity, 100); if (v === null || v < 1) return bad('seats');
    u.capacity = v;
  }
  if (body.perKmRate !== undefined) { const v = num(body.perKmRate, 1000); if (v === null) return bad('per-km rate'); u.perKmRate = v; }
  if (body.perDayRate !== undefined) { const v = num(body.perDayRate, 200000); if (v === null) return bad('per-day rate'); u.perDayRate = v; }
  if (body.baseFare !== undefined) { const v = num(body.baseFare, 100000); if (v === null) return bad('base fare'); u.baseFare = v; }
  if (body.isLuxury !== undefined) u.isLuxury = !!body.isLuxury;
  if (body.isActive !== undefined) u.isActive = !!body.isActive;
  Object.assign(u, cleanClass(body, vehicle?.type));
  // Photos can only be removed or reordered, never replaced with arbitrary links.
  if (body.photos !== undefined) {
    if (!Array.isArray(body.photos)) return bad('photos');
    const existing = new Set(vehicle?.photos || []);
    u.photos = [...new Set(body.photos)].filter((p) => existing.has(p));
  }
  return { updates: u };
}

function pickProfileEdits(body = {}) {
  const u = {};
  const bad = (field) => ({ error: `Check the ${field}` });
  if (body.name !== undefined) { const v = str(body.name, 2, 60); if (v === null) return bad('name'); u.name = v; }
  if (body.city !== undefined) { const v = str(body.city, 0, 60); if (v === null) return bad('city'); u.city = v; }
  if (body.whatsappNumber !== undefined) {
    const raw = String(body.whatsappNumber).trim();
    if (raw === '') u.whatsappNumber = '';
    else if (!isValidIndianPhone(raw)) return bad('WhatsApp number');
    else u.whatsappNumber = formatPhone(raw);
  }
  if (body.upiNumber !== undefined) {
    const raw = String(body.upiNumber).trim();
    if (raw === '') u.upiNumber = '';
    else if (!isValidIndianPhone(raw)) return bad('UPI number');
    else u.upiNumber = formatPhone(raw).slice(3);
  }
  if (body.upiId !== undefined) {
    const v = String(body.upiId).trim();
    if (v !== '' && !/^[\w.\-]{2,64}@[A-Za-z]{2,32}$/.test(v)) return bad('UPI ID');
    u.upiId = v;
  }
  return { updates: u };
}

module.exports = { pickVehicleEdits, pickProfileEdits };
