'use strict';

const crypto = require('crypto');
const Problem = require('../models/Problem');
const Notification = require('../models/Notification');

const XP_BY_DIFFICULTY = {
  Easy: 50,
  Medium: 100,
  Hard: 180
};

const DAILY_BONUS_XP = 75;

const BADGE_CATALOG = [
  {
    id: 'first-solve',
    name: 'First Blood',
    icon: '🚀',
    description: 'Solve your first coding problem.',
    condition: (u) => u.solvedProblems.length >= 1
  },
  {
    id: 'solver-5',
    name: 'Problem Solver',
    icon: '⚡',
    description: 'Solve 5 distinct coding problems.',
    condition: (u) => u.solvedProblems.length >= 5
  },
  {
    id: 'solver-10',
    name: 'Algorithm Builder',
    icon: '🧠',
    description: 'Solve 10 distinct coding problems.',
    condition: (u) => u.solvedProblems.length >= 10
  },
  {
    id: 'streak-3',
    name: 'Consistent Coder',
    icon: '🔥',
    description: 'Reach a 3-day coding streak.',
    condition: (u) => (u.streak?.longest || u.streak?.current || 0) >= 3
  },
  {
    id: 'streak-7',
    name: 'Week Warrior',
    icon: '🏆',
    description: 'Reach a 7-day coding streak.',
    condition: (u) => (u.streak?.longest || u.streak?.current || 0) >= 7
  },
  {
    id: 'daily-challenger',
    name: 'Daily Challenger',
    icon: '📅',
    description: 'Complete at least 1 Daily Coding Challenge.',
    condition: (u) => (u.dailyChallengesCompleted?.length || 0) >= 1
  },
  {
    id: 'level-3',
    name: 'Rising Arena Star',
    icon: '💎',
    description: 'Reach Level 3 through earned XP.',
    condition: (u) => (u.level || 1) >= 3
  },
  {
    id: 'path-finisher',
    name: 'Certified Graduate',
    icon: '🎓',
    description: 'Earn a learning path completion certificate.',
    condition: (u) => (u.completedPaths?.length || 0) >= 1
  }
];

function computeLevelFromXp(xp = 0) {
  const safeXp = Math.max(0, Number(xp) || 0);
  const level = Math.floor(Math.sqrt(safeXp / 100)) + 1;
  const currentLevelFloor = (level - 1) * (level - 1) * 100;
  const nextLevelTarget = level * level * 100;
  const progressPct = Math.min(
    100,
    Math.round(((safeXp - currentLevelFloor) / (nextLevelTarget - currentLevelFloor)) * 100)
  );
  return { level, xp: safeXp, currentLevelFloor, nextLevelTarget, progressPct };
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function getDailyChallengeProblem(dateKey = getTodayKey()) {
  const count = await Problem.countDocuments({ isPublished: true });
  if (count === 0) return null;

  const hash = crypto.createHash('sha256').update(dateKey).digest();
  const index = hash.readUInt32BE(0) % count;

  const problem = await Problem.findOne({ isPublished: true })
    .select('-testCases')
    .sort({ code: 1 })
    .skip(index);

  return problem;
}

async function createNotification(userId, payload) {
  return Notification.create({
    user: userId,
    type: payload.type || 'info',
    title: payload.title,
    message: payload.message,
    meta: payload.meta || {}
  });
}

async function unlockEligibleBadges(user) {
  const owned = new Set((user.badges || []).map((b) => b.id));
  const newlyUnlocked = [];

  for (const def of BADGE_CATALOG) {
    if (!owned.has(def.id) && def.condition(user)) {
      const badge = {
        id: def.id,
        name: def.name,
        icon: def.icon,
        description: def.description,
        unlockedAt: new Date()
      };
      user.badges.push(badge);
      newlyUnlocked.push(badge);
      await createNotification(user._id, {
        type: 'achievement',
        title: `Badge Unlocked: ${def.icon} ${def.name}`,
        message: def.description,
        meta: { badgeId: def.id }
      });
    }
  }

  return newlyUnlocked;
}

/**
 * Awards XP, updates level, detects Daily Challenge completion,
 * unlocks eligible achievement badges, and writes MongoDB notifications.
 */
async function awardProgressOnAccept({ user, problem, isFirstSolve }) {
  const previousLevel = user.level || 1;
  let xpAwarded = 0;

  if (isFirstSolve) {
    xpAwarded += XP_BY_DIFFICULTY[problem.difficulty] || 50;
  } else {
    xpAwarded += 10; // Small practice XP for repeat accepted runs
  }

  const today = getTodayKey();
  const dailyProblem = await getDailyChallengeProblem(today);
  let completedDailyToday = false;

  if (
    dailyProblem &&
    dailyProblem._id.toString() === problem._id.toString() &&
    !(user.dailyChallengesCompleted || []).includes(today)
  ) {
    user.dailyChallengesCompleted.push(today);
    xpAwarded += DAILY_BONUS_XP;
    completedDailyToday = true;
    await createNotification(user._id, {
      type: 'challenge',
      title: 'Daily Challenge Completed! 📅',
      message: `You solved today's challenge (${problem.title}) and earned +${DAILY_BONUS_XP} bonus XP.`,
      meta: { dateKey: today, problemCode: problem.code }
    });
  }

  user.xp = (user.xp || 0) + xpAwarded;
  const levelInfo = computeLevelFromXp(user.xp);
  user.level = levelInfo.level;

  if (levelInfo.level > previousLevel) {
    await createNotification(user._id, {
      type: 'level_up',
      title: `Level Up! You reached Level ${levelInfo.level}`,
      message: `You now have ${user.xp} total XP on CodeArena.`,
      meta: { level: levelInfo.level, xp: user.xp }
    });
  }

  const newlyUnlockedBadges = await unlockEligibleBadges(user);
  await user.save();

  return {
    xpAwarded,
    levelInfo,
    completedDailyToday,
    newlyUnlockedBadges
  };
}

function generateCertificateId(trackId) {
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  const slug = String(trackId || 'path').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return `CA-CERT-${slug}-${rand}`;
}

module.exports = {
  BADGE_CATALOG,
  XP_BY_DIFFICULTY,
  DAILY_BONUS_XP,
  computeLevelFromXp,
  getTodayKey,
  getDailyChallengeProblem,
  createNotification,
  unlockEligibleBadges,
  awardProgressOnAccept,
  generateCertificateId
};
