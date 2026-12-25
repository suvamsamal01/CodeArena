'use strict';

const User = require('../models/User');
const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const Contest = require('../models/Contest');
const ContestParticipation = require('../models/ContestParticipation');
const { asyncHandler } = require('../middleware/errorHandler');

const getDashboard = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('solvedProblems', 'code slug title difficulty points');
  const [totalByDiff, recentSubmissions, upcomingContests] = await Promise.all([
    Problem.aggregate([
      { $match: { isPublished: true } },
      { $group: { _id: '$difficulty', count: { $sum: 1 } } }
    ]),
    Submission.find({ user: req.user._id })
      .populate('problem', 'code slug title difficulty')
      .sort({ createdAt: -1 })
      .limit(12),
    Contest.find({ isPublished: true, endTime: { $gte: new Date() } })
      .sort({ startTime: 1 })
      .limit(5)
  ]);

  const totals = { Easy: 0, Medium: 0, Hard: 0 };
  totalByDiff.forEach((row) => {
    if (totals[row._id] !== undefined) totals[row._id] = row.count;
  });

  const solved = { Easy: 0, Medium: 0, Hard: 0 };
  (user.solvedProblems || []).forEach((p) => {
    if (solved[p.difficulty] !== undefined) solved[p.difficulty] += 1;
  });

  res.json({
    success: true,
    dashboard: {
      user: {
        name: user.name,
        handle: user.handle,
        score: user.score,
        rating: user.rating,
        streak: user.streak
      },
      totals,
      solved,
      totalSolved: user.solvedProblems.length,
      recentSubmissions,
      upcomingContests
    }
  });
});

const getLeaderboard = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const users = await User.find({ isActive: true, role: 'student' })
    .select('name handle photoURL score rating solvedProblems streak')
    .sort({ score: -1, rating: -1, createdAt: 1 })
    .limit(limit);

  const rankings = [];
  for (let i = 0; i < users.length; i++) {
    const u = users[i];
    const contestsParticipated = await ContestParticipation.countDocuments({ user: u._id });
    rankings.push({
      rank: i + 1,
      handle: u.handle,
      name: u.name,
      photoURL: u.photoURL || '',
      score: u.score,
      rating: u.rating,
      solvedCount: u.solvedProblems.length,
      streak: u.streak?.current || 0,
      contestsParticipated
    });
  }

  res.json({ success: true, leaderboard: rankings });
});

const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [usersCount, problemsCount, submissionsCount, contestsCount, verdictBreakdown] = await Promise.all([
    User.countDocuments(),
    Problem.countDocuments(),
    Submission.countDocuments(),
    Contest.countDocuments(),
    Submission.aggregate([{ $group: { _id: '$verdict', count: { $sum: 1 } } }])
  ]);

  res.json({
    success: true,
    analytics: {
      usersCount,
      problemsCount,
      submissionsCount,
      contestsCount,
      verdictBreakdown
    }
  });
});

const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .select('name handle email role score rating isActive createdAt solvedProblems')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, users });
});

module.exports = { getDashboard, getLeaderboard, getAdminAnalytics, listUsers };
