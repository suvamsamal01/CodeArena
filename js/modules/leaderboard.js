/**
 * Leaderboard & Elo Rating Tiers Module (`pages/leaderboard.html`).
 * Fetches live user rankings from `GET /api/leaderboard` (MongoDB).
 * Falls back cleanly to sample preview data only if the backend is offline.
 */

import { loadLeaderboard, loadTiers } from '../core/data-loader.js';
import { apiFetch } from '../core/api.js';
import { h, icon, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';

function getTierForRating(rating) {
  if (rating >= 2400) return { tier: 'Grandmaster', tierCls: 'tier-gm' };
  if (rating >= 2000) return { tier: 'Master', tierCls: 'tier-master' };
  if (rating >= 1700) return { tier: 'Candidate', tierCls: 'tier-cand' };
  if (rating >= 1400) return { tier: 'Specialist', tierCls: 'tier-spec' };
  return { tier: 'Apprentice', tierCls: 'tier-app' };
}

export function renderRatingTiers(container, tiers) {
  if (!container) return;
  clear(container);
  tiers.forEach((tier) => {
    container.appendChild(
      h('div', { className: 'tier-row' }, [
        h('div', { className: `tier-badge-icon ${tier.cls}`, text: tier.code }),
        h('div', { className: 'tier-info' }, [
          h('strong', { text: tier.name }),
          h('span', { text: tier.note })
        ]),
        h('span', { className: 'tier-elo', text: tier.range })
      ])
    );
  });
}

async function initLeaderboardPage() {
  initModalSystem();
  await Promise.all([renderNavbar('leaderboard'), renderFooter()]);
  const tiers = await loadTiers();
  renderRatingTiers(document.getElementById('tier-list'), tiers);

  let rows = [];
  let isLive = false;
  try {
    const res = await apiFetch('/api/leaderboard?limit=50');
    if (Array.isArray(res.leaderboard) && res.leaderboard.length > 0) {
      isLive = true;
      rows = res.leaderboard.map((u) => {
        const t = getTierForRating(u.rating || 1200);
        return {
          rank: u.rank,
          name: u.name || u.handle,
          handle: u.handle,
          photoURL: u.photoURL || '',
          score: u.score ?? 0,
          rating: u.rating ?? 1200,
          solved: u.solvedCount ?? 0,
          streak: u.streak ?? 0,
          country: '—',
          ...t
        };
      });
    }
  } catch {
    // Fallback below if backend is offline
  }

  if (!isLive) {
    const sample = await loadLeaderboard();
    rows = sample.map((s) => ({
      ...s,
      name: s.handle,
      photoURL: '',
      score: s.solved * 100
    }));
  } else {
    const notice = document.querySelector('.notice-banner');
    if (notice) {
      clear(notice).append(
        h('span', { className: 'badge badge-live', text: 'MongoDB Live' }),
        h('span', { text: 'Real-time rankings synced from registered CodeArena accounts.' })
      );
    }
  }

  const filterWrap = document.getElementById('lb-tier-filters');
  const sortSelect = document.getElementById('lb-sort');
  const searchInput = document.getElementById('lb-search');
  const tbody = document.getElementById('lb-tbody');
  const emptyEl = document.getElementById('lb-empty');

  let activeTier = 'All';
  let sortBy = 'rating';
  let query = '';

  const renderTable = () => {
    const q = query.trim().toLowerCase();
    const filtered = rows
      .filter((r) => (activeTier === 'All' || r.tier === activeTier) && (!q || r.handle.toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q)))
      .sort((a, b) => (b[sortBy] ?? 0) - (a[sortBy] ?? 0));

    clear(tbody);
    if (emptyEl) emptyEl.hidden = filtered.length > 0;

    filtered.forEach((row, idx) => {
      const avatar = row.photoURL
        ? h('img', { src: row.photoURL, alt: row.name, className: 'nav-user-avatar', referrerpolicy: 'no-referrer' })
        : h('span', { className: `tier-pill-dot ${row.tierCls}`, text: (row.name || row.handle).slice(0, 2).toUpperCase() });

      tbody.appendChild(
        h('tr', {}, [
          h('td', { className: 'problem-id', text: `#${idx + 1}` }),
          h('td', {}, [
            h('div', { className: 'problem-title-cell' }, [
              avatar,
              h('div', {}, [
                h('strong', { style: { display: 'block', lineHeight: 1.2 }, text: row.name || row.handle }),
                h('span', { className: 'mono', style: { fontSize: '0.72rem', color: 'var(--text-muted)' }, text: `@${row.handle}` })
              ])
            ])
          ]),
          h('td', {}, [h('span', { className: `tier-badge-inline ${row.tierCls}`, text: row.tier })]),
          h('td', { className: 'mono', style: { color: 'var(--accent-fuchsia)', fontWeight: 600 }, text: `${row.rating} (${row.score} pts)` }),
          h('td', { className: 'mono', text: row.solved }),
          h('td', { className: 'mono', text: `${row.streak}d` })
        ])
      );
    });
  };

  if (filterWrap) {
    const names = ['All', ...tiers.map((t) => t.name)];
    const renderPills = () => {
      clear(filterWrap);
      names.forEach((name) => {
        filterWrap.appendChild(
          h('button', {
            type: 'button',
            className: `filter-pill${activeTier === name ? ' active' : ''}`,
            text: name === 'All' ? 'All Tiers' : name,
            onClick: () => {
              activeTier = name;
              renderPills();
              renderTable();
            }
          })
        );
      });
    };
    renderPills();
  }

  sortSelect?.addEventListener('change', () => {
    sortBy = sortSelect.value;
    renderTable();
  });

  searchInput?.addEventListener('input', () => {
    query = searchInput.value;
    renderTable();
  });

  const searchBox = searchInput?.parentElement;
  if (searchBox && !searchBox.querySelector('svg')) {
    searchBox.prepend(icon('search', { size: 16 }));
  }

  renderTable();
  initAnimations();
}

if (document.body.dataset.page === 'leaderboard') {
  initLeaderboardPage();
}
