const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { createEnquiry } = require('../controllers/enquiryController');

const rateLimit = require('express-rate-limit');
const router = express.Router();
// A real person sends a few enquiries; a bot sends hundreds.
const enquiryLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 6, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many enquiries from this connection. Please try again in an hour or call us. / बहुत ज़्यादा पूछताछ। एक घंटे बाद कोशिश करें या हमें कॉल करें।' } });

// Public: anyone can submit a service enquiry (wedding/corporate/tour/other).
// optionalAuth links the user if they happen to be signed in.
router.post('/', enquiryLimiter, optionalAuth, createEnquiry);

module.exports = router;
