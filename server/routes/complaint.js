const express = require('express');
const { protect } = require('../middleware/auth');
const { fileComplaint, myComplaints } = require('../controllers/complaintController');

const rateLimit = require('express-rate-limit');
const router = express.Router();
const complaintLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 8, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many complaints from this connection. Please try again later or call us.' } });

// Riders and drivers (any logged-in non-admin) can file + see their own.
router.post('/', complaintLimiter, protect, fileComplaint);
router.get('/mine', protect, myComplaints);

module.exports = router;
