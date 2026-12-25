'use strict';

const fs = require('fs');
const path = require('path');
const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const CourseProgress = require('../models/CourseProgress');
const User = require('../models/User');
const { computeLevelFromXp, createNotification } = require('../services/gamificationService');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

function loadTracks() {
  try {
    return JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../data/tracks.json'), 'utf8'));
  } catch {
    return [];
  }
}

const getLearningPaths = asyncHandler(async (req, res) => {
  const tracks = loadTracks();
  let progressMap = new Map();

  if (req.user) {
    const docs = await CourseProgress.find({ user: req.user._id });
    progressMap = new Map(docs.map((d) => [d.trackId, d]));
  }

  const paths = tracks.map((t) => {
    const p = progressMap.get(t.id);
    return {
      ...t,
      completedModules: p?.completedModules || [],
      userProgressPct: p?.progressPct ?? 0
    };
  });

  res.json({ success: true, paths });
});

const toggleModuleComplete = asyncHandler(async (req, res) => {
  const { trackId } = req.params;
  const { moduleTitle } = req.body;
  const tracks = loadTracks();
  const track = tracks.find((t) => t.id === trackId);
  if (!track) throw new ApiError(404, 'Learning path not found');

  const doc = await CourseProgress.findOneAndUpdate(
    { user: req.user._id, trackId },
    { $setOnInsert: { user: req.user._id, trackId, completedModules: [] } },
    { upsert: true, new: true }
  );

  const set = new Set(doc.completedModules || []);
  const wasCompleted = set.has(moduleTitle);
  if (wasCompleted) set.delete(moduleTitle);
  else set.add(moduleTitle);

  doc.completedModules = [...set];
  const total = Math.max(1, (track.syllabus || []).length);
  const prevPct = doc.progressPct || 0;
  doc.progressPct = Math.min(100, Math.round((doc.completedModules.length / total) * 100));
  await doc.save();

  if (prevPct < 100 && doc.progressPct === 100) {
    const user = await User.findById(req.user._id);
    user.xp = (user.xp || 0) + 100;
    user.level = computeLevelFromXp(user.xp).level;
    await user.save();
    await createNotification(user._id, {
      type: 'achievement',
      title: `Track Completed: ${track.title}`,
      message: 'You completed 100% of this learning path and earned +100 XP! Claim your certificate on Badges.',
      meta: { trackId }
    });
  }

  res.json({ success: true, progress: doc });
});

const listQuizQuestions = asyncHandler(async (req, res) => {
  const { topic, difficulty, limit = 20 } = req.query;
  const filter = {};
  if (topic && topic !== 'All') filter.topic = topic;
  if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) filter.difficulty = difficulty;

  const questions = await QuizQuestion.find(filter)
    .select('-correctIndex')
    .sort({ createdAt: -1 })
    .limit(Math.min(50, Math.max(1, Number(limit) || 20)));

  const topics = await QuizQuestion.distinct('topic');
  res.json({ success: true, topics, questions });
});

const submitQuiz = asyncHandler(async (req, res) => {
  const { answers = [], topic = 'Mixed' } = req.body;
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new ApiError(400, 'Provide at least one quiz answer.');
  }

  const ids = answers.map((a) => a.questionId);
  const questions = await QuizQuestion.find({ _id: { $in: ids } }).select('+correctIndex');
  const qMap = new Map(questions.map((q) => [q._id.toString(), q]));

  let score = 0;
  let xpEarned = 0;
  const graded = [];

  for (const ans of answers) {
    const q = qMap.get(String(ans.questionId));
    if (!q) continue;
    const correct = Number(ans.selectedIndex) === q.correctIndex;
    if (correct) {
      score += 1;
      xpEarned += q.points || 20;
    }
    graded.push({
      questionId: q._id,
      selectedIndex: Number(ans.selectedIndex),
      correct,
      correctIndex: q.correctIndex,
      explanation: q.explanation || ''
    });
  }

  const total = graded.length;
  const percentage = total ? Math.round((score / total) * 100) : 0;

  const attempt = await QuizAttempt.create({
    user: req.user._id,
    topic,
    score,
    total,
    percentage,
    xpEarned,
    answers: graded.map(({ questionId, selectedIndex, correct }) => ({ questionId, selectedIndex, correct }))
  });

  if (xpEarned > 0) {
    const user = await User.findById(req.user._id);
    user.xp = (user.xp || 0) + xpEarned;
    user.level = computeLevelFromXp(user.xp).level;
    await user.save();
  }

  res.status(201).json({ success: true, attempt, graded });
});

const getMyQuizAttempts = asyncHandler(async (req, res) => {
  const attempts = await QuizAttempt.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20);
  res.json({ success: true, attempts });
});

const createQuizQuestion = asyncHandler(async (req, res) => {
  const question = await QuizQuestion.create({
    ...req.body,
    createdBy: req.user._id
  });
  res.status(201).json({ success: true, message: 'Quiz question created', question });
});

module.exports = {
  getLearningPaths,
  toggleModuleComplete,
  listQuizQuestions,
  submitQuiz,
  getMyQuizAttempts,
  createQuizQuestion
};
