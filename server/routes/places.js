const express = require('express');
const rateLimit = require('express-rate-limit');
const { suggest } = require('../utils/places');
const router = express.Router();
// Outstation towns (names only; their distance comes from the town list in the app).
const TOWNS = ['Madhubani', 'Muzaffarpur', 'Samastipur', 'Sitamarhi', 'Saharsa', 'Bodh Gaya', 'Vaishali', 'Rajgir', 'Nalanda', 'Deoghar', 'Patna', 'Ranchi', 'Kolkata', 'Janakpur', 'Kathmandu']
  .map((name) => ({ name, city: '', alias: '', lat: null, lng: null }));
// GET /api/places?q=tower&city=Darbhanga&kind=town  (public; typing sends a few of these a second)
router.get('/', rateLimit({ windowMs: 60 * 1000, max: 90, standardHeaders: true, legacyHeaders: false }), (req, res) => {
  const city = ['Darbhanga', 'Muzaffarpur'].includes(req.query.city) ? req.query.city : undefined;
  const extra = req.query.kind === 'town' ? TOWNS : [];
  res.set('Cache-Control', 'public, max-age=3600');
  res.json({ places: suggest(req.query.q, { city, extra }) });
});
module.exports = router;
