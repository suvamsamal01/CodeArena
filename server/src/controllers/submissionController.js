'use strict';

const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const User = require('../models/User');
const Contest = require('../models/Contest');
const ContestParticipation = require('../models/ContestParticipation');
const { executeSingle, evaluateTestCases } = require('../services/judge0Service');
const { awardProgressOnAccept } = require('../services/gamificationService');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function updateUserStreak(user) {
  const today = todayKey();
  const last = user.streak?.lastSolvedDate;
  if (last === today) return;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const current = last === yesterday ? (user.streak?.current || 0) + 1 : 1;
  const longest = Math.max(user.streak?.longest || 0, current);
  user.streak = { current, longest, lastSolvedDate: today };
}

/**
 * POST /api/submissions/run
 * Executes code via Judge0 against either custom stdin OR visible sample cases.
 * Never exposes hidden test cases and does not mutate leaderboard scores.
 */
const runCode = asyncHandler(async (req, res) => {
  const { problemId, language, code, customInput } = req.body;

  if (customInput !== undefined && customInput !== null) {
    const result = await executeSingle({
      code,
      language,
      stdin: String(customInput)
    });
    return res.json({
      success: true,
      mode: 'custom',
      result
    });
  }

  if (!problemId) {
    throw new ApiError(400, 'Provide either customInput or a problemId to run sample tests.');
  }

  const problem = await Problem.findById(problemId).select('+testCases');
  if (!problem) throw new ApiError(404, 'Problem not found');

  const sampleCases = (problem.testCases || []).filter((tc) => !tc.isHidden);
  if (sampleCases.length === 0) {
    throw new ApiError(400, 'This problem has no sample test cases configured.');
  }

  const evaluation = await evaluateTestCases({
    code,
    language,
    testCases: sampleCases,
    timeLimitSec: problem.timeLimitSec,
    memoryLimitKb: problem.memoryLimitKb
  });

  return res.json({
    success: true,
    mode: 'sample',
    ...evaluation
  });
});

/**
 * POST /api/submissions/submit
 * Executes code against ALL test cases (visible + hidden) via Judge0,
 * persists the Submission, updates Problem stats, User solved/score/streak,
 * and ContestParticipation (if contestId is supplied during a live contest).
 */
const submitSolution = asyncHandler(async (req, res) => {
  const { problemId, language, code, contestId } = req.body;

  const problem = await Problem.findById(problemId).select('+testCases');
  if (!problem || !problem.isPublished) {
    throw new ApiError(404, 'Problem not found');
  }

  if (!problem.testCases || problem.testCases.length === 0) {
    throw new ApiError(400, 'This problem has no test cases configured yet.');
  }

  let liveContest = null;
  if (contestId) {
    liveContest = await Contest.findById(contestId);
    if (!liveContest) throw new ApiError(404, 'Contest not found');
    const now = Date.now();
    if (now < liveContest.startTime.getTime() || now > liveContest.endTime.getTime()) {
      throw new ApiError(400, 'Submissions for this contest are only allowed while it is live.');
    }
  }

  const evaluation = await evaluateTestCases({
    code,
    language,
    testCases: problem.testCases,
    timeLimitSec: problem.timeLimitSec,
    memoryLimitKb: problem.memoryLimitKb
  });

  const submission = await Submission.create({
    user: req.user._id,
    problem: problem._id,
    contest: liveContest ? liveContest._id : null,
    language,
    code,
    mode: 'submit',
    ...evaluation
  });

  // Update problem counters
  await Problem.findByIdAndUpdate(problem._id, {
    $inc: {
      'stats.totalSubmissions': 1,
      ...(evaluation.verdict === 'Accepted' ? { 'stats.acceptedSubmissions': 1 } : {})
    }
  });

  // Update user solved set, score, streak, XP, level, badges & notifications on Accepted verdict
  let gamification = null;
  if (evaluation.verdict === 'Accepted') {
    const user = await User.findById(req.user._id);
    const alreadySolved = user.solvedProblems.some((id) => id.toString() === problem._id.toString());
    if (!alreadySolved) {
      user.solvedProblems.push(problem._id);
      user.score += problem.points || 100;
    }
    updateUserStreak(user);
    gamification = await awardProgressOnAccept({
      user,
      problem,
      isFirstSolve: !alreadySolved
    });
  }

  // Update contest participation score & penalty
  if (liveContest) {
    const part = await ContestParticipation.findOneAndUpdate(
      { contest: liveContest._id, user: req.user._id },
      { $setOnInsert: { contest: liveContest._id, user: req.user._id } },
      { upsert: true, new: true }
    );

    const probKey = problem._id.toString();
    const alreadySolvedInContest = part.solvedProblems.some((sp) => sp.problem.toString() === probKey);

    if (!alreadySolvedInContest) {
      if (evaluation.verdict === 'Accepted') {
        const wrongBefore = part.wrongAttempts.get(probKey) || 0;
        const minutesElapsed = Math.max(0, Math.floor((Date.now() - liveContest.startTime.getTime()) / 60000));
        part.solvedProblems.push({
          problem: problem._id,
          solvedAt: new Date(),
          attemptsBeforeAc: wrongBefore
        });
        part.score += problem.points || 100;
        part.penaltyMinutes += minutesElapsed + wrongBefore * 20;
        await part.save();
      } else {
        part.wrongAttempts.set(probKey, (part.wrongAttempts.get(probKey) || 0) + 1);
        await part.save();
      }
    }
  }

  res.status(201).json({
    success: true,
    submission,
    ...(gamification ? { gamification } : {})
  });
});

const getMySubmissions = asyncHandler(async (req, res) => {
  const { problemId, limit = 30 } = req.query;
  const filter = { user: req.user._id };
  if (problemId) filter.problem = problemId;

  const submissions = await Submission.find(filter)
    .populate('problem', 'code slug title difficulty')
    .sort({ createdAt: -1 })
    .limit(Math.min(100, Math.max(1, Number(limit) || 30)));

  res.json({ success: true, submissions });
});

module.exports = { runCode, submitSolution, getMySubmissions };
