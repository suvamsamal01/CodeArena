'use strict';

const express = require('express');
const { body } = require('express-validator');
const {
  getLearningPaths,
  toggleModuleComplete,
  listQuizQuestions,
  submitQuiz,
  getMyQuizAttempts,
  createQuizQuestion
} = require('../controllers/learningController');
const { authenticate, optionalAuth, authorize } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/paths', optionalAuth, getLearningPaths);
router.post(
  '/paths/:trackId/toggle-module',
  authenticate,
  [body('moduleTitle').isString().trim().notEmpty().withMessage('moduleTitle is required')],
  validateRequest,
  toggleModuleComplete
);

router.get('/quizzes', optionalAuth, listQuizQuestions);
router.post('/quizzes/submit', authenticate, submitQuiz);
router.get('/quizzes/attempts/me', authenticate, getMyQuizAttempts);
router.post(
  '/quizzes',
  authenticate,
  authorize('admin'),
  [
    body('title').trim().notEmpty(),
    body('topic').trim().notEmpty(),
    body('question').trim().notEmpty(),
    body('options').isArray({ min: 2, max: 6 }),
    body('correctIndex').isInt({ min: 0 })
  ],
  validateRequest,
  createQuizQuestion
);

module.exports = router;
