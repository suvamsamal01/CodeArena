'use strict';

const express = require('express');
const { body } = require('express-validator');
const { startInterview, listMyInterviews, submitInterview } = require('../controllers/interviewController');
const { authenticate } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/me', listMyInterviews);
router.post(
  '/start',
  [
    body('difficulty').optional().isIn(['Easy', 'Medium', 'Hard']),
    body('language').optional().isIn(['javascript', 'python', 'c', 'cpp', 'java']),
    body('durationMinutes').optional().isInt({ min: 5, max: 120 })
  ],
  validateRequest,
  startInterview
);
router.post(
  '/:id/submit',
  aiLimiter,
  [
    body('code').isString().isLength({ min: 1, max: 65536 }).withMessage('Code is required'),
    body('language').optional().isIn(['javascript', 'python', 'c', 'cpp', 'java'])
  ],
  validateRequest,
  submitInterview
);

module.exports = router;
