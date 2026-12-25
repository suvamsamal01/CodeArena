'use strict';

const express = require('express');
const { body } = require('express-validator');
const { getStatus, chat, explain, debug, hint, optimize, review } = require('../controllers/aiController');
const { aiLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

const aiBodyValidators = [
  body('language').optional().isIn(['python', 'java', 'cpp', 'javascript']).withMessage('Language must be python, java, cpp, or javascript'),
  body('code').optional().isString().isLength({ max: 32000 }).withMessage('Code exceeds maximum length'),
  body('message').optional().isString().isLength({ max: 4000 }).withMessage('Message exceeds maximum length'),
  body('problemContext').optional().isString().isLength({ max: 4000 }),
  body('errorOutput').optional().isString().isLength({ max: 4000 }),
  body('history').optional().isArray({ max: 24 })
];

router.get('/status', getStatus);
router.post('/chat', aiLimiter, aiBodyValidators, validateRequest, chat);
router.post('/explain', aiLimiter, aiBodyValidators, validateRequest, explain);
router.post('/debug', aiLimiter, aiBodyValidators, validateRequest, debug);
router.post('/hint', aiLimiter, aiBodyValidators, validateRequest, hint);
router.post('/optimize', aiLimiter, aiBodyValidators, validateRequest, optimize);
router.post('/review', aiLimiter, aiBodyValidators, validateRequest, review);

module.exports = router;
