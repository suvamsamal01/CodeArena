'use strict';

const User = require('../models/User');
const { env, getConfigStatus } = require('../config/env');
const { getFirebaseAdmin } = require('../config/firebase');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { signToken } = require('../middleware/auth');

function sanitizeHandleBase(raw) {
  const cleaned = String(raw || 'coder')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned.length >= 3 ? cleaned : `user_${cleaned || 'ca'}`;
}

async function generateUniqueHandle(email, name) {
  const base = sanitizeHandleBase((email || '').split('@')[0] || name);
  let candidate = base;
  let suffix = 1;
  while (await User.exists({ handle: candidate })) {
    candidate = `${base.slice(0, 22)}${suffix}`;
    suffix += 1;
  }
  return candidate;
}

/**
 * GET /api/auth/firebase-config
 * Returns ONLY public Firebase Web App config (never private Admin credentials).
 */
const getFirebaseConfig = asyncHandler(async (_req, res) => {
  const { firebaseClientConfigured, firebaseAdminConfigured } = getConfigStatus();
  res.json({
    success: true,
    configured: firebaseClientConfigured && firebaseAdminConfigured,
    clientConfigured: firebaseClientConfigured,
    adminConfigured: firebaseAdminConfigured,
    config: firebaseClientConfigured
      ? {
          apiKey: env.firebase.apiKey,
          authDomain: env.firebase.authDomain,
          projectId: env.firebase.projectId,
          storageBucket: env.firebase.storageBucket,
          messagingSenderId: env.firebase.messagingSenderId,
          appId: env.firebase.appId
        }
      : null
  });
});

const register = asyncHandler(async (req, res) => {
  const { name, handle, email, password, preferredLanguage } = req.body;

  const existing = await User.findOne({
    $or: [{ email: email.toLowerCase() }, { handle: handle.toLowerCase() }]
  });
  if (existing) {
    throw new ApiError(409, 'An account with that email or handle already exists.');
  }

  const passwordHash = await User.hashPassword(password);
  const user = await User.create({
    name,
    handle,
    email,
    passwordHash,
    authProvider: 'local',
    role: 'student', // Never allow self-registration as admin
    preferredLanguage: preferredLanguage || 'javascript'
  });

  const token = signToken(user);
  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token,
    user: user.toJSON()
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.passwordHash && user.authProvider === 'google') {
    throw new ApiError(401, 'This account uses Google Sign-In. Please click "Continue with Google".');
  }

  const valid = await user.verifyPassword(password);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);
  res.json({
    success: true,
    message: 'Logged in successfully',
    token,
    user: user.toJSON()
  });
});

/**
 * POST /api/auth/google
 * Verifies a Firebase ID token from Google Sign-In, auto-creates a user account
 * on first login, stores name/email/photoURL, and returns a CodeArena JWT.
 */
const googleLogin = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  const { firebaseAdminConfigured } = getConfigStatus();
  if (!firebaseAdminConfigured) {
    throw new ApiError(
      503,
      'Firebase Admin is not configured on the backend. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in server/.env.'
    );
  }

  let decoded;
  try {
    const admin = getFirebaseAdmin();
    decoded = await admin.auth().verifyIdToken(idToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired Google sign-in token. Please try again.');
  }

  const email = (decoded.email || '').toLowerCase();
  if (!email) {
    throw new ApiError(400, 'Google account did not return an email address.');
  }

  const name = (decoded.name || email.split('@')[0] || 'CodeArena User').trim().slice(0, 60);
  const photoURL = decoded.picture || '';
  const googleUid = decoded.uid;

  let user = await User.findOne({ $or: [{ googleUid }, { email }] });
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    const handle = await generateUniqueHandle(email, name);
    user = await User.create({
      name,
      handle,
      email,
      googleUid,
      photoURL,
      authProvider: 'google',
      role: 'student'
    });
  } else {
    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated.');
    }
    user.googleUid = googleUid;
    if (photoURL) user.photoURL = photoURL;
    if (!user.name && name) user.name = name;
    if (user.authProvider === 'local') user.authProvider = 'both';
    await user.save();
  }

  const token = signToken(user);
  res.status(isNewUser ? 201 : 200).json({
    success: true,
    isNewUser,
    message: isNewUser ? 'Account created with Google' : 'Signed in with Google',
    token,
    user: user.toJSON()
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully. Remove the Bearer token on the client.'
  });
});

const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('solvedProblems', 'code slug title difficulty points');
  res.json({ success: true, user });
});

const updateMe = asyncHandler(async (req, res) => {
  const allowed = {};
  if (typeof req.body.name === 'string') allowed.name = req.body.name.trim();
  if (typeof req.body.bio === 'string') allowed.bio = req.body.bio.trim();
  if (req.body.preferredLanguage) allowed.preferredLanguage = req.body.preferredLanguage;

  const user = await User.findByIdAndUpdate(req.user._id, allowed, { new: true, runValidators: true });
  res.json({ success: true, message: 'Profile updated', user });
});

module.exports = { getFirebaseConfig, register, login, googleLogin, logout, getMe, updateMe };
