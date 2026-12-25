/**
 * Student Dashboard Module (`pages/dashboard.html`).
 * Pulls live MongoDB stats, daily coding streak, score, difficulty breakdown,
 * and submission history (with code viewer modal) from `GET /api/dashboard`.
 * Preserves local bookmarks, contest reminders, tracks, and graceful fallback.
 */

import { loadProblems, loadContests, loadTracks } from '../core/data-loader.js';
import { requireAuth, getCurrentUser } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { getState, subscribe, toggleBookmark } from '../core/store.js';
import { resolveLink } from '../core/config.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem, openModal, openTrackModal } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

function formatRelativeTime(iso) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function verdictBadgeClass(verdict) {
  if (verdict === 'Accepted') return 'badge-live';
  if (verdict === 'Wrong Answer') return 'badge-hard';
  if (verdict === 'Time Limit Exceeded' || verdict === 'Memory Limit Exceeded') return 'badge-medium';
  return 'badge-hard';
}

function openSubmissionModal(sub) {
  const title = sub.problem?.title || 'Submission';
  const wrap = h('div', {}, [
    h('div', { className: 'modal-meta-row' }, [
      h('span', { className: `badge ${verdictBadgeClass(sub.verdict)}`, text: sub.verdict }),
      h('span', { className: 'badge badge-purple', text: sub.language }),
      sub.totalCount ? h('span', { className: 'badge badge-phase', text: `${sub.passedCount}/${sub.totalCount} tests` }) : null,
      sub.executionTimeMs !== null && sub.executionTimeMs !== undefined
        ? h('span', { className: 'badge badge-phase', text: `${sub.executionTimeMs} ms` })
        : null,
      sub.memoryKb !== null && sub.memoryKb !== undefined
        ? h('span', { className: 'badge badge-phase', text: `${(sub.memoryKb / 1024).toFixed(1)} MB` })
        : null
    ]),
    sub.errorMessage
      ? h('pre', { className: 'example-box', style: { borderColor: 'var(--hard-border)' }, text: sub.errorMessage })
      : null,
    h('div', { className: 'modal-section-label', text: 'Submitted Code' }),
    h('pre', { className: 'example-box', style: { maxHeight: '360px', overflow: 'auto' }, text: sub.code || '(No code stored)' })
  ]);

  openModal({
    title: `${sub.problem?.code ? sub.problem.code + ' · ' : ''}${title}`,
    bodyEl: wrap,
    footerButtons: [{ label: 'Close', className: 'btn-secondary' }]
  });
}

function renderDashboard({ problems, contests, tracks, serverData }) {
  const state = getState();
  const authUser = getCurrentUser();
  const displayName = serverData?.user?.name || authUser?.name || state.profile.displayName;

  const greetingEl = document.getElementById('dash-greeting');
  if (greetingEl) greetingEl.textContent = `Welcome back, ${displayName}`;

  const totals = serverData?.totals || {
    Easy: problems.filter((p) => p.difficulty === 'Easy').length,
    Medium: problems.filter((p) => p.difficulty === 'Medium').length,
    Hard: problems.filter((p) => p.difficulty === 'Hard').length
  };
  const solved = serverData?.solved || {
    Easy: problems.filter((p) => p.difficulty === 'Easy' && state.solvedIds.includes(p.id)).length,
    Medium: problems.filter((p) => p.difficulty === 'Medium' && state.solvedIds.includes(p.id)).length,
    Hard: problems.filter((p) => p.difficulty === 'Hard' && state.solvedIds.includes(p.id)).length
  };

  const totalProblems = totals.Easy + totals.Medium + totals.Hard;
  const totalSolved = serverData ? serverData.totalSolved : solved.Easy + solved.Medium + solved.Hard;
  const streakCurrent = serverData?.user?.streak?.current ?? 0;
  const streakLongest = serverData?.user?.streak?.longest ?? 0;
  const score = serverData?.user?.score ?? totalSolved * 100;
  const rating = serverData?.user?.rating ?? 1200;

  const kpiWrap = document.getElementById('dash-kpis');
  if (kpiWrap) {
    const kpis = [
      {
        label: 'Problems Solved',
        value: `${totalSolved}/${totalProblems}`,
        sub: serverData ? 'Synced with MongoDB' : 'Local browser progress'
      },
      {
        label: 'Daily Streak',
        value: `${streakCurrent}d`,
        sub: `Longest: ${streakLongest}d`
      },
      {
        label: 'Arena Points',
        value: `${score}`,
        sub: `Rating: ${rating} Elo`
      },
      {
        label: 'Bookmarks Saved',
        value: `${state.bookmarkedIds.length}`,
        sub: `${state.contestReminders.length} contest reminders`
      }
    ];
    clear(kpiWrap);
    kpis.forEach((k) => {
      kpiWrap.appendChild(
        h('article', { className: 'glass-card kpi-card' }, [
          h('span', { className: 'kpi-label', text: k.label }),
          h('strong', { className: 'kpi-value gradient-text', text: k.value }),
          h('span', { className: 'kpi-sub', text: k.sub })
        ])
      );
    });
  }

  // Daily Coding Streak (7-day visual tracker)
  const streakWeekEl = document.getElementById('dash-streak-week');
  const streakBadgeEl = document.getElementById('dash-streak-badge');
  const streakSubEl = document.getElementById('dash-streak-subtitle');
  const activeDates = new Set();
  (serverData?.recentSubmissions || []).forEach((s) => {
    if (s.createdAt) activeDates.add(new Date(s.createdAt).toISOString().slice(0, 10));
  });
  (state.recentActivity || []).forEach((a) => {
    if (a.timestamp) activeDates.add(new Date(a.timestamp).toISOString().slice(0, 10));
  });
  if (serverData?.user?.streak?.lastSolvedDate) {
    activeDates.add(serverData.user.streak.lastSolvedDate);
  }

  // Compute local fallback streak if backend isn't returning a higher value
  let localStreak = 0;
  for (let offset = 0; offset < 30; offset++) {
    const d = new Date(Date.now() - offset * 86400000).toISOString().slice(0, 10);
    if (activeDates.has(d)) localStreak += 1;
    else if (offset > 0) break;
  }
  const effectiveStreak = Math.max(streakCurrent, localStreak);
  if (streakBadgeEl) {
    streakBadgeEl.textContent = `🔥 ${effectiveStreak} day streak`;
  }
  if (streakSubEl) {
    const todayIso = new Date().toISOString().slice(0, 10);
    streakSubEl.textContent = activeDates.has(todayIso)
      ? `Great job! You coded today. Longest streak: ${Math.max(streakLongest, effectiveStreak)}d.`
      : `Solve at least 1 problem today to extend your streak. Longest: ${Math.max(streakLongest, effectiveStreak)}d.`;
  }
  if (streakWeekEl) {
    clear(streakWeekEl);
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date(Date.now() - i * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const done = activeDates.has(iso);
      const isToday = i === 0;
      streakWeekEl.appendChild(
        h('div', { className: `streak-day${done ? ' active' : ''}${isToday ? ' today' : ''}` }, [
          h('span', { className: 'streak-day-name', text: dayLabels[dt.getDay()] }),
          h('strong', { className: 'streak-day-num', text: String(dt.getDate()) }),
          h('span', { className: 'streak-day-dot', text: done ? '✓' : '·' })
        ])
      );
    }
  }

  // Difficulty Breakdown
  const diffWrap = document.getElementById('dash-difficulty-bars');
  if (diffWrap) {
    clear(diffWrap);
    ['Easy', 'Medium', 'Hard'].forEach((level) => {
      const done = solved[level] || 0;
      const tot = totals[level] || 0;
      const ratio = tot ? Math.round((done / tot) * 100) : 0;

      diffWrap.appendChild(
        h('div', { className: 'progress-row' }, [
          h('div', { className: 'progress-row-head' }, [
            h('span', { className: `badge badge-${level.toLowerCase()}`, text: level }),
            h('span', { className: 'mono', text: `${done} / ${tot} (${ratio}%)` })
          ]),
          h('div', { className: 'track-progress-bar' }, [
            h('div', { className: `track-progress-fill fill-${level.toLowerCase()}`, style: { width: `${ratio}%` } })
          ])
        ])
      );
    });
  }

  // Submission History / Recent Activity
  const actWrap = document.getElementById('dash-activity');
  if (actWrap) {
    clear(actWrap);
    const serverSubs = serverData?.recentSubmissions || [];

    if (serverSubs.length > 0) {
      serverSubs.slice(0, 8).forEach((sub) => {
        actWrap.appendChild(
          h('button', {
            type: 'button',
            className: 'activity-row activity-row-btn',
            onClick: () => openSubmissionModal(sub)
          }, [
            h('div', { style: { textAlign: 'left' } }, [
              h('strong', { text: sub.problem?.title || 'Submission' }),
              h('span', { className: 'mono', text: `${sub.problem?.code || ''} · ${sub.language} · ${formatRelativeTime(sub.createdAt)}` })
            ]),
            h('div', { className: 'activity-meta' }, [
              h('span', { className: `badge ${verdictBadgeClass(sub.verdict)}`, text: sub.verdict }),
              h('span', {
                className: 'mono',
                text: sub.executionTimeMs !== null && sub.executionTimeMs !== undefined ? `${sub.executionTimeMs} ms` : 'View code'
              })
            ])
          ])
        );
      });
    } else if (state.recentActivity.length > 0) {
      state.recentActivity.slice(0, 6).forEach((entry) => {
        actWrap.appendChild(
          h('div', { className: 'activity-row' }, [
            h('div', {}, [
              h('strong', { text: entry.title }),
              h('span', { className: 'mono', text: `${entry.problemId} · ${entry.language}` })
            ]),
            h('div', { className: 'activity-meta' }, [
              h('span', { className: 'badge badge-live', text: 'Accepted' }),
              h('span', { className: 'mono', text: entry.runtimeMs !== null ? `${entry.runtimeMs.toFixed(1)} ms` : formatRelativeTime(entry.timestamp) })
            ])
          ])
        );
      });
    } else {
      actWrap.appendChild(
        h('div', { className: 'empty-state' }, [
          h('p', { text: 'No submissions yet. Solve a problem in Practice to track your history and daily streak.' }),
          h('a', { href: resolveLink('pages/practice.html#sandbox'), className: 'btn btn-primary btn-sm', text: 'Solve a Problem' })
        ])
      );
    }
  }

  // Saved Bookmarks
  const bmWrap = document.getElementById('dash-bookmarks');
  if (bmWrap) {
    clear(bmWrap);
    const saved = problems.filter((p) => state.bookmarkedIds.includes(p.id));
    if (saved.length === 0) {
      bmWrap.appendChild(
        h('p', { className: 'muted-note', text: 'No bookmarks saved yet. Click the bookmark icon on any problem in Practice.' })
      );
    } else {
      saved.forEach((p) => {
        bmWrap.appendChild(
          h('div', { className: 'contest-row' }, [
            h('div', { className: 'contest-info' }, [
              h('strong', { text: `${p.id} · ${p.title}` }),
              h('span', { text: `${p.difficulty} · ${(p.topics || []).join(', ')}` })
            ]),
            h('div', { className: 'row-actions' }, [
              p.sandboxId
                ? h('a', { href: resolveLink(`pages/practice.html?problem=${encodeURIComponent(p.sandboxId)}#sandbox`), className: 'btn btn-outline-glow btn-sm', text: 'Run' })
                : null,
              h('button', {
                type: 'button',
                className: 'btn btn-ghost btn-sm',
                text: 'Remove',
                onClick: () => {
                  toggleBookmark(p.id);
                  showToast(`Removed bookmark for ${p.title}.`, 'info');
                }
              })
            ])
          ])
        );
      });
    }
  }

  // Contest Reminders
  const remWrap = document.getElementById('dash-reminders');
  if (remWrap) {
    clear(remWrap);
    const reminded = contests.filter((c) => state.contestReminders.includes(c.id));
    if (reminded.length === 0) {
      remWrap.appendChild(
        h('p', { className: 'muted-note', text: 'No contest reminders set. Visit Contests to toggle alerts.' })
      );
    } else {
      reminded.forEach((c) => {
        remWrap.appendChild(
          h('div', { className: 'contest-row' }, [
            h('div', { className: 'contest-info' }, [
              h('strong', { text: c.title }),
              h('span', { text: c.schedule })
            ]),
            h('span', { className: 'badge badge-purple', text: 'Reminded' })
          ])
        );
      });
    }
  }

  // Recommended Tracks
  const trackWrap = document.getElementById('dash-tracks');
  if (trackWrap) {
    clear(trackWrap);
    tracks.slice(0, 3).forEach((t) => {
      trackWrap.appendChild(
        h('button', {
          type: 'button',
          className: 'glass-card track-mini-btn',
          onClick: () => openTrackModal(t)
        }, [
          h('div', { className: 'track-meta' }, [h('span', { text: t.level }), h('span', { text: t.count })]),
          h('strong', { text: t.title }),
          h('div', { className: 'track-progress-bar' }, [
            h('div', { className: 'track-progress-fill', style: { width: `${t.progress}%` } })
          ])
        ])
      );
    });
  }
}

async function initDashboard() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('dashboard'), renderFooter()]);
  const [problems, contests, tracks] = await Promise.all([loadProblems(), loadContests(), loadTracks()]);

  let serverData = null;
  try {
    const res = await apiFetch('/api/dashboard');
    serverData = res.dashboard || null;
  } catch {
    // Gracefully fall back to local cache if backend/DB is temporarily offline
  }

  renderDashboard({ problems, contests, tracks, serverData });
  subscribe(() => renderDashboard({ problems, contests, tracks, serverData }));
  initAnimations();
}

initDashboard();
