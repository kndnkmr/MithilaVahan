const express = require('express');
const rateLimit = require('express-rate-limit');
const { recordEvent } = require('../controllers/adminExtrasController');
const router = express.Router();
// Anonymous, cheap, and capped per visitor so it cannot be used to flood the database.
router.post('/', rateLimit({ windowMs: 60 * 1000, max: 40, standardHeaders: true, legacyHeaders: false }), recordEvent);
module.exports = router;
