const express = require('express');
const rateLimit = require('express-rate-limit');
const { setLanguage, register, login, getMe, setEmergencyContact, forgotPassword, resetPassword, changePassword, deleteAccount } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Throttle auth endpoints to slow brute-force attempts.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again later.' },
});

// Stricter limiter for reset requests (each one can send an email).
const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many reset requests. Please try again in an hour.' },
});

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/forgot-password', resetLimiter, forgotPassword);
router.put('/reset-password/:token', authLimiter, resetPassword);
router.put('/change-password', protect, authLimiter, changePassword);
router.get('/me', protect, getMe);
router.delete('/me', protect, authLimiter, deleteAccount);
router.put('/emergency-contact', protect, setEmergencyContact);
router.put('/language', protect, setLanguage);

module.exports = router;
