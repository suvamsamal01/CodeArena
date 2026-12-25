'use strict';

const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Notification = require('../models/Notification');
const {
  BADGE_CATALOG,
  DAILY_BONUS_XP,
  computeLevelFromXp,
  getTodayKey,
  getDailyChallengeProblem,
  createNotification,
  unlockEligibleBadges,
  generateCertificateId
} = require('../services/gamificationService');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

function loadTracksManifest() {
  try {
    const file = path.resolve(__dirname, '../../../data/tracks.json');
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

const getProgress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const levelInfo = computeLevelFromXp(user.xp || 0);
  const ownedMap = new Map((user.badges || []).map((b) => [b.id, b]));

  const badges = BADGE_CATALOG.map((def) => {
    const unlocked = ownedMap.get(def.id);
    return {
      id: def.id,
      name: def.name,
      icon: def.icon,
      description: def.description,
      unlocked: Boolean(unlocked),
      unlockedAt: unlocked?.unlockedAt || null
    };
  });

  const today = getTodayKey();
  res.json({
    success: true,
    progress: {
      ...levelInfo,
      score: user.score || 0,
      rating: user.rating || 1200,
      solvedCount: user.solvedProblems?.length || 0,
      streak: user.streak || { current: 0, longest: 0, lastSolvedDate: null },
      dailyChallengesCompleted: user.dailyChallengesCompleted || [],
      completedDailyToday: (user.dailyChallengesCompleted || []).includes(today),
      badges,
      unlockedBadgeCount: user.badges?.length || 0,
      totalBadgeCount: BADGE_CATALOG.length,
      completedPaths: user.completedPaths || []
    }
  });
});

const getDailyChallenge = asyncHandler(async (req, res) => {
  const dateKey = getTodayKey();
  const problem = await getDailyChallengeProblem(dateKey);
  const completedToday = req.user
    ? (req.user.dailyChallengesCompleted || []).includes(dateKey)
    : false;

  res.json({
    success: true,
    dateKey,
    bonusXp: DAILY_BONUS_XP,
    completedToday,
    problem
  });
});

const getNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 25));
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(limit),
    Notification.countDocuments({ user: req.user._id, read: false })
  ]);

  res.json({ success: true, unreadCount, notifications });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { read: true } },
    { new: true }
  );
  if (!notif) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, notification: notif });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ success: true, message: 'All notifications marked as read' });
});

const getCertificates = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('name handle completedPaths solvedProblems');
  const tracks = loadTracksManifest();
  res.json({
    success: true,
    user: { name: user.name, handle: user.handle, solvedCount: user.solvedProblems?.length || 0 },
    tracks,
    certificates: user.completedPaths || []
  });
});

const issueCertificate = asyncHandler(async (req, res) => {
  const { trackId } = req.body;
  const tracks = loadTracksManifest();
  const track = tracks.find((t) => t.id === trackId);
  if (!track) throw new ApiError(404, 'Learning path track not found');

  const user = await User.findById(req.user._id);
  const existing = (user.completedPaths || []).find((p) => p.trackId === track.id);
  if (existing) {
    return res.json({
      success: true,
      alreadyIssued: true,
      certificate: existing,
      recipientName: user.name
    });
  }

  // Require real solved progress in MongoDB before issuing a certificate
  const minRequired = 1;
  if ((user.solvedProblems?.length || 0) < minRequired) {
    throw new ApiError(
      400,
      `Solve at least ${minRequired} problem via Judge0 submission before claiming a certificate.`
    );
  }

  const certificate = {
    trackId: track.id,
    title: track.title,
    certificateId: generateCertificateId(track.id),
    completedAt: new Date()
  };

  user.completedPaths.push(certificate);
  await createNotification(user._id, {
    type: 'certificate',
    title: `Certificate Earned: 🎓 ${track.title}`,
    message: `Certificate ID ${certificate.certificateId} has been issued to ${user.name}.`,
    meta: { certificateId: certificate.certificateId, trackId: track.id }
  });
  await unlockEligibleBadges(user);
  await user.save();

  res.status(201).json({
    success: true,
    alreadyIssued: false,
    certificate,
    recipientName: user.name
  });
});

module.exports = {
  getProgress,
  getDailyChallenge,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getCertificates,
  issueCertificate
};
