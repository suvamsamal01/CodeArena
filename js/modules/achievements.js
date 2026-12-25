/**
 * Achievements, XP/Level Progression, Daily Challenge & Certificates Module
 * (`pages/achievements.html`) backed by `/api/engagement/*` (MongoDB).
 */

import { requireAuth, getCurrentUser } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { resolveLink } from '../core/config.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem, openModal } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

function openCertificateView({ recipientName, title, certificateId, completedAt }) {
  const certEl = h('div', { className: 'certificate-preview' }, [
    h('div', { className: 'cert-eyebrow', text: 'CODEARENA · CERTIFICATE OF COMPLETION' }),
    h('p', { className: 'cert-sub', text: 'This certifies that' }),
    h('h2', { className: 'cert-name gradient-text', text: recipientName || 'CodeArena Developer' }),
    h('p', { className: 'cert-sub', text: 'has successfully completed the learning path' }),
    h('h3', { className: 'cert-track', text: title }),
    h('div', { className: 'cert-meta mono' }, [
      h('span', { text: `ID: ${certificateId}` }),
      h('span', { text: `Issued: ${new Date(completedAt).toLocaleDateString()}` })
    ])
  ]);

  openModal({
    title: 'Verified Certificate',
    bodyEl: certEl,
    footerButtons: [
      {
        label: 'Print / Save PDF',
        className: 'btn-primary',
        close: false,
        onClick: () => window.print()
      },
      { label: 'Close', className: 'btn-secondary' }
    ]
  });
}

function renderProgress(progress) {
  const lvlBadge = document.getElementById('xp-level-badge');
  const xpVal = document.getElementById('xp-total-value');
  const nextLabel = document.getElementById('xp-next-label');
  const fill = document.getElementById('xp-progress-fill');
  const sub = document.getElementById('xp-subtitle');
  const statsRow = document.getElementById('xp-stats-row');

  if (lvlBadge) lvlBadge.textContent = `Level ${progress.level}`;
  if (xpVal) xpVal.textContent = `${progress.xp} XP`;
  if (nextLabel) nextLabel.textContent = `${progress.xp} / ${progress.nextLevelTarget} XP`;
  if (fill) fill.style.width = `${progress.progressPct}%`;
  if (sub) sub.textContent = `${progress.nextLevelTarget - progress.xp} XP needed for Level ${progress.level + 1}`;

  if (statsRow) {
    clear(statsRow).append(
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${progress.solvedCount}` }), h('span', { text: 'Solved' })]),
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${progress.streak?.current || 0}d` }), h('span', { text: 'Streak' })]),
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${progress.unlockedBadgeCount}/${progress.totalBadgeCount}` }), h('span', { text: 'Badges' })])
    );
  }

  const badgesCount = document.getElementById('badges-count-badge');
  const badgesGrid = document.getElementById('badges-grid');
  if (badgesCount) badgesCount.textContent = `${progress.unlockedBadgeCount} / ${progress.totalBadgeCount} Unlocked`;
  if (badgesGrid) {
    clear(badgesGrid);
    (progress.badges || []).forEach((b) => {
      badgesGrid.appendChild(
        h('article', { className: `glass-card badge-card${b.unlocked ? ' unlocked' : ' locked'}` }, [
          h('div', { className: 'badge-icon-lg', text: b.icon }),
          h('h3', { text: b.name }),
          h('p', { text: b.description }),
          h('span', {
            className: `badge ${b.unlocked ? 'badge-live' : 'badge-phase'}`,
            text: b.unlocked ? `Unlocked ${new Date(b.unlockedAt).toLocaleDateString()}` : 'Locked'
          })
        ])
      );
    });
  }
}

function renderDailyChallenge(daily) {
  const dateLabel = document.getElementById('daily-date-label');
  const statusBadge = document.getElementById('daily-status-badge');
  const body = document.getElementById('daily-challenge-body');
  if (!body) return;

  if (dateLabel) dateLabel.textContent = `Featured for ${daily.dateKey}`;
  if (statusBadge) {
    statusBadge.className = daily.completedToday ? 'badge badge-live' : 'badge badge-purple';
    statusBadge.textContent = daily.completedToday ? 'Completed Today ✓' : `+${daily.bonusXp} Bonus XP`;
  }

  clear(body);
  const p = daily.problem;
  if (!p) {
    body.appendChild(h('p', { className: 'muted-note', text: 'Seed problems into MongoDB (`npm run seed`) to activate today’s Daily Challenge.' }));
    return;
  }

  body.append(
    h('div', { className: 'modal-meta-row', style: { marginBottom: '0.65rem' } }, [
      h('span', { className: 'badge badge-phase', text: p.code }),
      h('span', { className: `badge badge-${p.difficulty.toLowerCase()}`, text: p.difficulty }),
      ...(p.topics || []).slice(0, 3).map((t) => h('span', { className: 'tag', text: t }))
    ]),
    h('h3', { style: { fontSize: '1.3rem', marginBottom: '0.45rem' }, text: p.title }),
    h('p', { style: { color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1.1rem' }, text: p.description }),
    h('a', {
      href: resolveLink(`pages/practice.html?problem=${encodeURIComponent(p.slug)}#sandbox`),
      className: 'btn btn-primary btn-sm',
      text: daily.completedToday ? 'Review Solution' : 'Solve Daily Challenge'
    })
  );
}

function renderCertificates(certData, reloadAll) {
  const grid = document.getElementById('certificates-grid');
  if (!grid) return;
  clear(grid);

  const issuedMap = new Map((certData.certificates || []).map((c) => [c.trackId, c]));
  const userName = certData.user?.name || getCurrentUser()?.name || 'CodeArena Developer';

  (certData.tracks || []).forEach((track) => {
    const existing = issuedMap.get(track.id);
    grid.appendChild(
      h('article', { className: 'glass-card track-card' }, [
        h('div', { className: 'track-meta' }, [
          h('span', { text: track.level }),
          h('span', { className: `badge ${existing ? 'badge-live' : 'badge-phase'}`, text: existing ? 'Certified' : track.count })
        ]),
        h('h3', { className: 'track-title', text: track.title }),
        h('p', { className: 'track-desc', text: track.description }),
        h('div', { className: 'track-footer' }, [
          existing
            ? h('button', {
                type: 'button',
                className: 'btn btn-outline-glow btn-sm',
                style: { width: '100%' },
                text: 'View Certificate',
                onClick: () => openCertificateView({ recipientName: userName, ...existing })
              })
            : h('button', {
                type: 'button',
                className: 'btn btn-primary btn-sm',
                style: { width: '100%' },
                text: 'Generate Certificate',
                onClick: async () => {
                  try {
                    const res = await apiFetch('/api/engagement/certificates', {
                      method: 'POST',
                      body: JSON.stringify({ trackId: track.id })
                    });
                    showToast(`Certificate issued: ${res.certificate.certificateId}`, 'success');
                    openCertificateView({ recipientName: res.recipientName, ...res.certificate });
                    reloadAll();
                  } catch (err) {
                    showToast(err.message, 'info', 4500);
                  }
                }
              })
        ])
      ])
    );
  });
}

async function initAchievements() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('achievements'), renderFooter()]);

  const loadAll = async () => {
    try {
      const [progRes, dailyRes, certRes] = await Promise.all([
        apiFetch('/api/engagement/progress'),
        apiFetch('/api/engagement/daily-challenge'),
        apiFetch('/api/engagement/certificates')
      ]);
      renderProgress(progRes.progress);
      renderDailyChallenge(dailyRes);
      renderCertificates(certRes, loadAll);
    } catch (err) {
      showToast(`Could not load achievements: ${err.message}`, 'info', 4500);
      const body = document.getElementById('daily-challenge-body');
      if (body) {
        clear(body).appendChild(
          h('p', { className: 'muted-note', text: 'Start the Node.js backend with MongoDB connected to load live XP, badges, and certificates.' })
        );
      }
    }
  };

  await loadAll();
  initAnimations();
}

initAchievements();
