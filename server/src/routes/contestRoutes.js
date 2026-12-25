'use strict';

const express = require('express');
const { body } = require('express-validator');
const {
  listContests,
  getContest,
  joinContest,
  createContest,
  updateContest,
  deleteContest
} = require('../controllers/contestController');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, listContests);
router.get('/:idOrSlug', optionalAuth, getContest);
router.post('/:id/join', authenticate, joinContest);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('slug').trim().notEmpty(),
    body('title').trim().isLength({ min: 3, max: 120 }),
    body('startTime').isISO8601(),
    body('endTime').isISO8601()
  ],
  validateRequest,
  createContest
);

router.put('/:id', authenticate, authorize('admin'), updateContest);
router.delete('/:id', authenticate, authorize('admin'), deleteContest);

module.exports = router;
