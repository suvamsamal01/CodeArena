'use strict';

const express = require('express');
const { body } = require('express-validator');
const { getFirebaseConfig, register, login, googleLogin, logout, getMe, updateMe } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/firebase-config', getFirebaseConfig);

router.post(
  '/google',
  authLimiter,
  [body('idToken').isString().notEmpty().withMessage('Firebase ID token is required')],
  validateRequest,
  googleLogin
);

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
    body('handle')
      .trim()
      .toLowerCase()
      .matches(/^[a-z0-9_-]{3,28}$/)
      .withMessage('Handle must be 3–28 chars (letters, numbers, _ or -)'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
    body('preferredLanguage').optional().isIn(['javascript', 'python', 'cpp', 'java'])
  ],
  validateRequest,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').trim().isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  validateRequest,
  login
);

router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.patch(
  '/me',
  authenticate,
  [
    body('name').optional().trim().isLength({ min: 2, max: 60 }),
    body('bio').optional().trim().isLength({ max: 240 }),
    body('preferredLanguage').optional().isIn(['javascript', 'python', 'cpp', 'java'])
  ],
  validateRequest,
  updateMe
);

module.exports = router;
