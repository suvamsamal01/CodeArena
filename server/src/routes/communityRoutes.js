'use strict';

const express = require('express');
const { body } = require('express-validator');
const { listPosts, createPost, addReply, toggleLike, deletePost } = require('../controllers/communityController');
const { authenticate } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/posts', listPosts);
router.post(
  '/posts',
  authenticate,
  [
    body('title').trim().isLength({ min: 4, max: 140 }).withMessage('Title must be 4–140 chars'),
    body('body').trim().isLength({ min: 10, max: 5000 }).withMessage('Body must be 10–5000 chars'),
    body('category').optional().isIn(['DSA', 'Interview Prep', 'Debugging', 'System Design', 'Contests', 'General'])
  ],
  validateRequest,
  createPost
);
router.post(
  '/posts/:id/reply',
  authenticate,
  [body('body').trim().isLength({ min: 2, max: 2000 }).withMessage('Reply is required')],
  validateRequest,
  addReply
);
router.post('/posts/:id/like', authenticate, toggleLike);
router.delete('/posts/:id', authenticate, deletePost);

module.exports = router;
