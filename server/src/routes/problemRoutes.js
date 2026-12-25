'use strict';

const express = require('express');
const { body } = require('express-validator');
const {
  listProblems,
  getProblemBySlugOrId,
  createProblem,
  updateProblem,
  deleteProblem
} = require('../controllers/problemController');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, listProblems);
router.get('/:idOrSlug', optionalAuth, getProblemBySlugOrId);

router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('code').trim().notEmpty(),
    body('slug').trim().notEmpty(),
    body('title').trim().isLength({ min: 3, max: 120 }),
    body('difficulty').isIn(['Easy', 'Medium', 'Hard']),
    body('description').trim().notEmpty(),
    body('testCases').optional().isArray()
  ],
  validateRequest,
  createProblem
);

router.put('/:id', authenticate, authorize('admin'), updateProblem);
router.delete('/:id', authenticate, authorize('admin'), deleteProblem);

module.exports = router;
