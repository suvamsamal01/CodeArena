'use strict';

const express = require('express');
const { body } = require('express-validator');
const {
  getProgress,
  getDailyChallenge,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getCertificates,
  issueCertificate
} = require('../controllers/engagementController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/progress', authenticate, getProgress);
router.get('/daily-challenge', optionalAuth, getDailyChallenge);

router.get('/notifications', authenticate, getNotifications);
router.patch('/notifications/read-all', authenticate, markAllNotificationsRead);
router.patch('/notifications/:id/read', authenticate, markNotificationRead);

router.get('/certificates', authenticate, getCertificates);
router.post(
  '/certificates',
  authenticate,
  [body('trackId').isString().trim().notEmpty().withMessage('trackId is required')],
  validateRequest,
  issueCertificate
);

module.exports = router;
