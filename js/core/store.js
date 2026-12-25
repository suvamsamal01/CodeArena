/**
 * Unified localStorage state store for CodeArena (Local Preview Mode).
 * Shares solved problems, bookmarks, contest reminders, recent sandbox runs,
 * and editable profile preferences seamlessly across all pages & modules.
 *
 * When Phase 6 (Node.js + MongoDB) lands, only this store adapter needs to
 * sync with the backend API — feature modules remain decoupled.
 */

const STORAGE_KEY = 'codearena_state_v2';
const LEGACY_REMINDERS_KEY = 'codearena_contest_reminders';
const LEGACY_EMAIL_KEY = 'codearena_release_email';

const DEFAULT_STATE = {
  solvedIds: [],
  bookmarkedIds: [],
  contestReminders: [],
  recentActivity: [],
  releaseEmail: '',
  profile: {
    displayName: 'Arena Explorer',
    handle: 'local_coder',
    bio: 'Practicing algorithms, data structures, and interview patterns on CodeArena.',
    preferredLanguage: 'javascript',
    dailyGoal: 2
  }
};

const listeners = new Set();

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function hydrate() {
  const saved = safeRead(STORAGE_KEY, null);
  if (saved && typeof saved === 'object') {
    return {
      ...DEFAULT_STATE,
      ...saved,
      profile: { ...DEFAULT_STATE.profile, ...(saved.profile || {}) }
    };
  }

  // Migrate Phase 1 legacy keys without losing user state
  const legacyReminders = safeRead(LEGACY_REMINDERS_KEY, []);
  const legacyEmail = (() => {
    try {
      return localStorage.getItem(LEGACY_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  })();

  return {
    ...DEFAULT_STATE,
    contestReminders: Array.isArray(legacyReminders) ? legacyReminders : [],
    releaseEmail: legacyEmail
  };
}

let state = hydrate();

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    // Keep legacy reminder key mirrored for any external script checks
    localStorage.setItem(LEGACY_REMINDERS_KEY, JSON.stringify(state.contestReminders));
    if (state.releaseEmail) {
      localStorage.setItem(LEGACY_EMAIL_KEY, state.releaseEmail);
    }
  } catch {
    // Ignore storage quota errors cleanly
  }
  listeners.forEach((fn) => fn(getState()));
}

export function getState() {
  return structuredClone(state);
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isSolved(problemId) {
  return state.solvedIds.includes(problemId);
}

export function markSolved(problemId, meta = {}) {
  const already = state.solvedIds.includes(problemId);
  if (!already) {
    state.solvedIds = [...state.solvedIds, problemId];
  }
  addActivity({
    type: 'accepted',
    problemId,
    title: meta.title || problemId,
    runtimeMs: meta.runtimeMs ?? null,
    language: meta.language || 'javascript',
    timestamp: new Date().toISOString()
  });
  persist();
}

export function addActivity(entry) {
  state.recentActivity = [entry, ...state.recentActivity].slice(0, 20);
  persist();
}

export function isBookmarked(problemId) {
  return state.bookmarkedIds.includes(problemId);
}

export function toggleBookmark(problemId) {
  const next = new Set(state.bookmarkedIds);
  const added = !next.has(problemId);
  if (added) next.add(problemId);
  else next.delete(problemId);
  state.bookmarkedIds = [...next];
  persist();
  return added;
}

export function isContestReminded(contestId) {
  return state.contestReminders.includes(contestId);
}

export function toggleContestReminder(contestId) {
  const next = new Set(state.contestReminders);
  const added = !next.has(contestId);
  if (added) next.add(contestId);
  else next.delete(contestId);
  state.contestReminders = [...next];
  persist();
  return added;
}

export function setReleaseEmail(email) {
  state.releaseEmail = String(email || '').trim();
  persist();
}

export function updateProfile(patch) {
  state.profile = { ...state.profile, ...patch };
  persist();
}

export function resetLocalProgress() {
  state = {
    ...DEFAULT_STATE,
    profile: { ...DEFAULT_STATE.profile }
  };
  persist();
}
