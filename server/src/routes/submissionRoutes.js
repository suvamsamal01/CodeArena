'use strict';

const express = require('express');
const { body } = require('express-validator');
const { runCode, submitSolution, getMySubmissions } = require('../controllers/submissionController');
const { authenticate } = require('../middleware/auth');
const { executionLimiter } = require('../middleware/rateLimiter');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

router.get('/me', getMySubmissions);

router.post(
  '/run',
  executionLimiter,
  [
    body('language').isIn(['javascript', 'python', 'c', 'cpp', 'java']).withMessage('Unsupported language'),
    body('code').isString().isLength({ min: 1, max: 65536 }).withMessage('Code is required'),
    body('problemId').optional().isMongoId(),
    body('customInput').optional().isString().isLength({ max: 16384 })
  ],
  validateRequest,
  runCode
);

router.post(
  '/submit',
  executionLimiter,
  [
    body('problemId').isMongoId().withMessage('Valid problemId is required'),
    body('language').isIn(['javascript', 'python', 'c', 'cpp', 'java']).withMessage('Unsupported language'),
    body('code').isString().isLength({ min: 1, max: 65536 }).withMessage('Code is required'),
    body('contestId').optional().isMongoId()
  ],
  validateRequest,
  submitSolution
);

module.exports = router;
