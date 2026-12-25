'use strict';

const Contest = require('../models/Contest');
const ContestParticipation = require('../models/ContestParticipation');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const listContests = asyncHandler(async (req, res) => {
  const filter = req.user?.role === 'admin' ? {} : { isPublished: true };
  const contests = await Contest.find(filter)
    .populate('problems', 'code slug title difficulty points')
    .sort({ startTime: 1 });

  const items = [];
  for (const contest of contests) {
    const participantCount = await ContestParticipation.countDocuments({ contest: contest._id });
    const joined = req.user
      ? Boolean(await ContestParticipation.exists({ contest: contest._id, user: req.user._id }))
      : false;
    items.push({ ...contest.toJSON(), participantCount, joined });
  }

  res.json({ success: true, contests: items });
});

const getContest = asyncHandler(async (req, res) => {
  const key = req.params.idOrSlug;
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(key);
  const query = isObjectId ? { _id: key } : { slug: key.toLowerCase() };

  const contest = await Contest.findOne(query).populate('problems', 'code slug title difficulty points topics');
  if (!contest || (!contest.isPublished && req.user?.role !== 'admin')) {
    throw new ApiError(404, 'Contest not found');
  }

  const rankings = await ContestParticipation.find({ contest: contest._id })
    .populate('user', 'name handle rating')
    .sort({ score: -1, penaltyMinutes: 1, joinedAt: 1 })
    .limit(100);

  res.json({
    success: true,
    contest: contest.toJSON(),
    rankings: rankings.map((r, idx) => ({ rank: idx + 1, ...r.toJSON() }))
  });
});

const joinContest = asyncHandler(async (req, res) => {
  const contest = await Contest.findById(req.params.id);
  if (!contest || !contest.isPublished) {
    throw new ApiError(404, 'Contest not found');
  }
  if (Date.now() > contest.endTime.getTime()) {
    throw new ApiError(400, 'This contest has already ended.');
  }

  const participation = await ContestParticipation.findOneAndUpdate(
    { contest: contest._id, user: req.user._id },
    { $setOnInsert: { contest: contest._id, user: req.user._id, joinedAt: new Date() } },
    { upsert: true, new: true }
  );

  res.status(201).json({ success: true, message: 'Joined contest', participation });
});

const createContest = asyncHandler(async (req, res) => {
  const contest = await Contest.create({
    ...req.body,
    createdBy: req.user._id
  });
  res.status(201).json({ success: true, message: 'Contest created', contest });
});

const updateContest = asyncHandler(async (req, res) => {
  const contest = await Contest.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  if (!contest) throw new ApiError(404, 'Contest not found');
  res.json({ success: true, message: 'Contest updated', contest });
});

const deleteContest = asyncHandler(async (req, res) => {
  const contest = await Contest.findByIdAndDelete(req.params.id);
  if (!contest) throw new ApiError(404, 'Contest not found');
  await ContestParticipation.deleteMany({ contest: contest._id });
  res.json({ success: true, message: 'Contest deleted' });
});

module.exports = {
  listContests,
  getContest,
  joinContest,
  createContest,
  updateContest,
  deleteContest
};
