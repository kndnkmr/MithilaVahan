// Auth: register, login, get current user. Phone-first.

const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { formatPhone, isValidIndianPhone } = require('../utils/formatPhone');

function signToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
}

// Shape the user object sent to the client (never include password).
function publicUser(u) {
  return {
    id: u._id,
    name: u.name,
    phone: u.phone,
    email: u.email,
    role: u.role,
    city: u.city,
    isOnline: u.isOnline,
    driverStatus: u.driverStatus,
    whatsappNumber: u.whatsappNumber,
    upiId: u.upiId,
    upiNumber: u.upiNumber,
    qrImage: u.qrImage,
    documents: u.documents,
    ratingAvg: u.ratingAvg,
    ratingCount: u.ratingCount,
    emergencyContactName: u.emergencyContactName,
    emergencyContactPhone: u.emergencyContactPhone,
    referralCode: u.referralCode,
    referralCount: u.referralCount,
    lang: u.lang || '',
  };
}

// POST /api/auth/register
async function register(req, res) {
  try {
    const { name, phone, email, password, role, city, referralCode: refUsed } = req.body;

    if (!name || !phone || !password) {
      return res.status(400).json({ message: 'Name, phone, and password are required' });
    }
    if (!isValidIndianPhone(phone)) {
      return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Only allow rider/driver via public registration — admin is bootstrapped.
    const safeRole = role === 'driver' ? 'driver' : 'rider';

    const formattedPhone = formatPhone(phone);
    let exists = await User.findOne({ phone: formattedPhone });
    // Someone who deleted their account can sign up again with the same number: the old
    // account is anonymized now so the number is free (its data would otherwise wait 90 days).
    if (exists && exists.isDeleted) {
      await require('../utils/accountDeletion').anonymize(exists._id);
      exists = null;
    }
    if (email) {
      const sameEmail = await User.findOne({ email: String(email).toLowerCase().trim() });
      if (sameEmail && sameEmail.isDeleted) await require('../utils/accountDeletion').anonymize(sameEmail._id);
    }
    if (exists) {
      return res.status(400).json({ message: 'An account with this phone already exists' });
    }

    // Generate a short unique referral code (e.g. MV3F9K2Q).
    const genCode = () => 'MV' + Math.random().toString(36).slice(2, 8).toUpperCase();
    let referralCode = genCode();
    while (await User.exists({ referralCode })) referralCode = genCode();

    // Validate the referrer's code if one was used.
    let referredBy = '';
    if (refUsed) {
      const referrer = await User.findOne({ referralCode: String(refUsed).toUpperCase() });
      if (referrer) referredBy = referrer.referralCode;
    }

    const user = await User.create({
      name,
      phone: formattedPhone,
      email: email || undefined,
      password,
      role: safeRole,
      city: city || undefined,
      referralCode,
      referredBy,
      // drivers start unapproved; riders are usable immediately
      driverStatus: safeRole === 'driver' ? 'pending' : undefined,
    });

    if (safeRole === 'driver') require('../utils/signupAlerts').notifyAdminNewDriver(user);
    // Credit the referrer.
    if (referredBy) {
      await User.updateOne({ referralCode: referredBy }, { $inc: { referralCount: 1 } });
    }

    res.status(201).json({
      message: 'Registration successful!',
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Phone or email already in use' });
    }
    console.error('[500] Registration failed:', err.message);
    res.status(500).json({ message: 'Registration failed' });
  }
}

// POST /api/auth/login  (login by phone)
async function login(req, res) {
  try {
    const { phone, password } = req.body;
    if (!phone || !password) {
      return res.status(400).json({ message: 'Phone and password are required' });
    }

    const user = await User.findOne({ phone: formatPhone(phone) }).select('+password');
    if (!user) return res.status(401).json({ message: 'Invalid phone or password' });
    if (user.isSuspended) return res.status(403).json({ message: 'Account is deactivated' });

    const ok = await user.matchPassword(password);
    if (!ok) return res.status(401).json({ message: 'Invalid phone or password' });
    // Checked after the password, so this message is only seen by the account's owner.
    if (user.isDeleted) {
      return res.status(403).json({ message: 'This account was deleted. If that was a mistake, email support@mithilavahan.in within 90 days of deleting it and we can restore it.' });
    }

    res.json({
      message: 'Login successful!',
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('[500] Login failed:', err.message);
    res.status(500).json({ message: 'Login failed' });
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}

// PUT /api/auth/language  { lang: 'en' | 'hi' }  (saved on the account so it follows the person to any phone)
async function setLanguage(req, res) {
  const lang = req.body && req.body.lang;
  if (!['en', 'hi'].includes(lang)) return res.status(400).json({ message: 'Language must be en or hi' });
  req.user.lang = lang;
  await req.user.save();
  res.json({ lang });
}
// PUT /api/auth/emergency-contact  (rider sets their safety contact)
async function setEmergencyContact(req, res) {
  const { name, phone } = req.body;
  req.user.emergencyContactName = name || '';
  req.user.emergencyContactPhone = phone || '';
  await req.user.save();
  res.json({
    message: 'Emergency contact saved',
    emergencyContactName: req.user.emergencyContactName,
    emergencyContactPhone: req.user.emergencyContactPhone,
  });
}

// POST /api/auth/forgot-password  { phone }  (or { email })
// Emails a one-time reset link if the account has an email on file.
// The response is IDENTICAL whether or not the account exists / has an email,
// so this can't be used to discover which phone numbers are registered. The
// message tells email-less users how to get help instead of leaving them stuck.
const GENERIC_FORGOT_MESSAGE =
  'If this account has an email on file, we’ve sent a password reset link to it. ' +
  'No email on your account? Contact us on WhatsApp or at support@mithilavahan.in and we’ll reset it for you.';

async function forgotPassword(req, res) {
  try {
    const { phone, email } = req.body;
    if (!phone && !email) {
      return res.status(400).json({ message: 'Enter your mobile number' });
    }

    let user = null;
    if (phone) {
      if (!isValidIndianPhone(phone)) {
        return res.status(400).json({ message: 'Enter a valid 10-digit Indian mobile number' });
      }
      user = await User.findOne({ phone: formatPhone(phone) });
    } else {
      user = await User.findOne({ email: String(email).toLowerCase().trim() });
    }

    if (user && !user.isSuspended && !user.isDeleted && user.email) {
      // 32 random bytes; only the SHA-256 hash is stored, so a DB leak can't be
      // used to take over accounts.
      const resetToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      user.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
      await user.save({ validateBeforeSave: false });

      const { sendPasswordResetEmail, SITE } = require('../utils/email');
      await sendPasswordResetEmail(user, `${SITE}/reset-password/${resetToken}`);
    } else if (user) {
      console.log(`[password-reset] ${user.phone} asked for a reset but has no email (or is suspended) — admin can reset manually.`);
    }

    return res.json({ message: GENERIC_FORGOT_MESSAGE });
  } catch (err) {
    console.error('Forgot password error:', err.message);
    res.status(500).json({ message: 'Could not process the request. Please try again.' });
  }
}

// PUT /api/auth/reset-password/:token  { password }
// Sets a new password from a valid, unexpired, single-use link, then logs the
// user in (same as Promedicoz).
async function resetPassword(req, res) {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const hashed = crypto.createHash('sha256').update(String(req.params.token)).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpire: { $gt: Date.now() },
    });
    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
    }
    if (user.isSuspended || user.isDeleted) return res.status(403).json({ message: 'Account is deactivated' });

    user.password = password; // hashed by the model's pre-save hook
    user.resetPasswordToken = undefined; // single use
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({
      message: 'Password updated. You’re now logged in.',
      token: signToken(user),
      user: publicUser(user),
    });
  } catch (err) {
    console.error('Reset password error:', err.message);
    res.status(500).json({ message: 'Could not reset the password. Please try again.' });
  }
}

// Logged-in password change. Requires the current password.
async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from the current one' });
    }
    user.password = newPassword; // hashed by pre-save hook
    await user.save();
    // Fresh token: the change signs out every other device, but not this one.
    res.json({ message: 'Password changed', token: signToken(user), user: publicUser(user) });
  } catch (err) {
    console.error('Change password error:', err.message);
    res.status(500).json({ message: 'Could not change the password. Please try again.' });
  }
}

// DELETE /api/auth/me  { password }  — the user deletes their own account (90-day retention).
async function deleteAccount(req, res) {
  const { password } = req.body || {};
  if (!password) return res.status(400).json({ message: 'Enter your password to delete your account' });
  if (req.user.role === 'admin') return res.status(400).json({ message: 'Admin accounts cannot be deleted here' });
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(password))) return res.status(400).json({ message: 'Password is incorrect' });
  const del = require('../utils/accountDeletion');
  if (await del.activeTripCount(user) > 0) {
    return res.status(400).json({ message: 'You have a trip in progress. Finish or cancel it first, then delete your account.' });
  }
  await del.softDelete(user);
  res.json({ message: `Your account has been deleted. Your details are removed after ${del.RETENTION_DAYS} days.` });
}

module.exports = { deleteAccount, register, login, getMe, setEmergencyContact, publicUser, forgotPassword, resetPassword, changePassword, setLanguage };
