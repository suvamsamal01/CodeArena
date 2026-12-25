'use strict';

const Problem = require('../models/Problem');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listProblems = asyncHandler(async (req, res) => {
  const { difficulty, topic, search, page = 1, limit = 25, includeUnpublished } = req.query;
  const filter = {};

  if (!(includeUnpublished === 'true' && req.user?.role === 'admin')) {
    filter.isPublished = true;
  }
  if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
    filter.difficulty = difficulty;
  }
  if (topic) {
    filter.topics = topic;
  }
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(safe, 'i');
    filter.$or = [{ title: regex }, { code: regex }, { topics: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

  const [problems, total] = await Promise.all([
    Problem.find(filter)
      .select('-testCases')
      .sort({ code: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Problem.countDocuments(filter)
  ]);

  const solvedSet = new Set((req.user?.solvedProblems || []).map((id) => id.toString()));
  const items = problems.map((p) => ({
    ...p.toJSON(),
    solved: solvedSet.has(p._id.toString())
  }));

  res.json({
    success: true,
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum),
    problems: items
  });
});

const getProblemBySlugOrId = asyncHandler(async (req, res) => {
  const key = req.params.idOrSlug;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(key);
  const query = isObjectId ? { _id: key } : { $or: [{ slug: key.toLowerCase() }, { code: key.toUpperCase() }] };

  const includeHidden = req.user?.role === 'admin';
  const problem = await Problem.findOne(query).select('+testCases');

  if (!problem || (!problem.isPublished && !includeHidden)) {
    throw new ApiError(404, 'Problem not found');
  }

  const json = problem.toJSON();
  // Never expose hidden test cases to students
  json.sampleTestCases = (problem.testCases || []).filter((tc) => !tc.isHidden);
  if (!includeHidden) {
    delete json.testCases;
    json.hiddenTestCount = (problem.testCases || []).filter((tc) => tc.isHidden).length;
  }

  const solvedSet = new Set((req.user?.solvedProblems || []).map((id) => id.toString()));
  json.solved = solvedSet.has(problem._id.toString());

  res.json({ success: true, problem: json });
});

const createProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.create({
    ...req.body,
    createdBy: req.user._id
  });
  res.status(201).json({ success: true, message: 'Problem created', problem });
});

const updateProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  }).select('+testCases');
  if (!problem) throw new ApiError(404, 'Problem not found');
  res.json({ success: true, message: 'Problem updated', problem });
});

const deleteProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findByIdAndDelete(req.params.id);
  if (!problem) throw new ApiError(404, 'Problem not found');
  res.json({ success: true, message: 'Problem deleted' });
});

module.exports = {
  listProblems,
  getProblemBySlugOrId,
  createProblem,
  updateProblem,
  deleteProblem
};
