'use strict';

const express = require('express');
const {
  getDashboard,
  getLeaderboard,
  getAdminAnalytics,
  listUsers
} = require('../controllers/analyticsController');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', authenticate, getDashboard);
router.get('/leaderboard', getLeaderboard);
router.get('/admin/analytics', authenticate, authorize('admin'), getAdminAnalytics);
router.get('/admin/users', authenticate, authorize('admin'), listUsers);

module.exports = router;
