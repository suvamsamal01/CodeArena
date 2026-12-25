'use strict';

const Problem = require('../models/Problem');
const MockInterview = require('../models/MockInterview');
const { callGroqAPI } = require('../services/groqService');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

function parseScoreFromReview(text) {
  const m = String(text || '').match(/SCORE:\s*(\d{1,3})\s*\/\s*100/i);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : null;
}

const startInterview = asyncHandler(async (req, res) => {
  const { difficulty = 'Easy', language = 'javascript', durationMinutes = 30 } = req.body;
  const count = await Problem.countDocuments({ isPublished: true, difficulty });
  const filter = count > 0 ? { isPublished: true, difficulty } : { isPublished: true };
  const poolSize = await Problem.countDocuments(filter);
  if (poolSize === 0) {
    throw new ApiError(400, 'No problems found in MongoDB. Run `npm run seed` inside server/ first.');
  }

  const pick = Math.floor(Math.random() * poolSize);
  const problem = await Problem.findOne(filter).select('-testCases').skip(pick);

  const interview = await MockInterview.create({
    user: req.user._id,
    problem: problem._id,
    difficulty: problem.difficulty,
    language,
    durationMinutes: Math.min(120, Math.max(5, Number(durationMinutes) || 30)),
    startedAt: new Date()
  });

  res.status(201).json({
    success: true,
    interview: { ...interview.toJSON(), problem }
  });
});

const listMyInterviews = asyncHandler(async (req, res) => {
  const interviews = await MockInterview.find({ user: req.user._id })
    .populate('problem', 'code slug title difficulty')
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ success: true, interviews });
});

const submitInterview = asyncHandler(async (req, res) => {
  const { code = '', language } = req.body;
  const interview = await MockInterview.findOne({ _id: req.params.id, user: req.user._id }).populate(
    'problem',
    'code slug title difficulty description examples constraints'
  );
  if (!interview) throw new ApiError(404, 'Mock interview session not found');

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - interview.startedAt.getTime()) / 1000));
  const usedLang = language || interview.language;

  let reviewFeedback = '';
  let autoScore = null;

  const aiLang = ['python', 'java', 'cpp', 'javascript'].includes(usedLang) ? usedLang : 'javascript';
  const review = await callGroqAPI({
    mode: 'review',
    language: aiLang,
    code,
    problemContext: `${interview.problem.title} (${interview.problem.difficulty}): ${interview.problem.description}`
  });
  reviewFeedback = review.reply;
  autoScore = parseScoreFromReview(reviewFeedback) ?? 70;

  interview.submittedCode = code;
  interview.language = usedLang;
  interview.elapsedSeconds = elapsedSeconds;
  interview.completedAt = new Date();
  interview.status = elapsedSeconds > interview.durationMinutes * 60 ? 'expired' : 'completed';
  interview.reviewFeedback = reviewFeedback;
  interview.autoScore = autoScore;
  await interview.save();

  res.json({
    success: true,
    interview
  });
});

module.exports = { startInterview, listMyInterviews, submitInterview };
