/**
 * Reusable Contests Module (`pages/contests.html` + Landing preview helper).
 * Manages live Saturday countdown, category filters, and localStorage reminders.
 */

import { loadContests } from '../core/data-loader.js';
import { isContestReminded, toggleContestReminder } from '../core/store.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

function getNextSaturdayTarget() {
  const now = new Date();
  const target = new Date(now);
  const daysUntilSat = (6 - now.getDay() + 7) % 7;
  target.setDate(now.getDate() + (daysUntilSat === 0 && now.getHours() >= 20 ? 7 : daysUntilSat));
  target.setHours(20, 0, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 7);
  return target;
}

export function startContestCountdown({ daysId = 'cd-days', hoursId = 'cd-hours', minsId = 'cd-mins', secsId = 'cd-secs' } = {}) {
  const dEl = document.getElementById(daysId);
  const hEl = document.getElementById(hoursId);
  const mEl = document.getElementById(minsId);
  const sEl = document.getElementById(secsId);
  if (!dEl || !hEl || !mEl || !sEl) return;

  const target = getNextSaturdayTarget();
  const pad = (n) => String(n).padStart(2, '0');
  const tick = () => {
    const diff = Math.max(0, target.getTime() - Date.now());
    dEl.textContent = pad(Math.floor(diff / 86400000));
    hEl.textContent = pad(Math.floor((diff % 86400000) / 3600000));
    mEl.textContent = pad(Math.floor((diff % 3600000) / 60000));
    sEl.textContent = pad(Math.floor((diff % 60000) / 1000));
  };
  tick();
  setInterval(tick, 1000);
}

export function renderContestRows(container, contests) {
  if (!container) return;
  clear(container);

  contests.forEach((contest) => {
    const btn = h('button', { type: 'button' });
    const syncBtn = () => {
      const active = isContestReminded(contest.id);
      btn.className = active ? 'btn btn-outline-glow btn-sm' : 'btn btn-secondary btn-sm';
      btn.textContent = active ? 'Reminded ✓' : 'Remind Me';
      btn.setAttribute('aria-pressed', String(active));
    };
    syncBtn();
    btn.addEventListener('click', () => {
      const added = toggleContestReminder(contest.id);
      showToast(
        added ? `Reminder saved locally for ${contest.title}.` : `Removed local reminder for ${contest.title}.`,
        added ? 'success' : 'info'
      );
      syncBtn();
    });

    container.appendChild(
      h('div', { className: 'contest-row' }, [
        h('div', { className: 'contest-info' }, [
          h('strong', { text: contest.title }),
          h('span', { text: contest.schedule })
        ]),
        btn
      ])
    );
  });
}

async function initContestsPage() {
  initModalSystem();
  await Promise.all([renderNavbar('contests'), renderFooter()]);
  const contests = await loadContests();

  startContestCountdown();

  const filterEl = document.getElementById('contest-filters');
  const gridEl = document.getElementById('contests-grid');
  if (!gridEl) return;

  let activeCategory = 'All';
  const categories = ['All', ...new Set(contests.map((c) => c.category).filter(Boolean))];

  const renderGrid = () => {
    const list = activeCategory === 'All' ? contests : contests.filter((c) => c.category === activeCategory);
    clear(gridEl);
    list.forEach((c) => {
      const remBtn = h('button', { type: 'button' });
      const sync = () => {
        const active = isContestReminded(c.id);
        remBtn.className = active ? 'btn btn-outline-glow btn-sm' : 'btn btn-primary btn-sm';
        remBtn.textContent = active ? 'Reminded ✓' : 'Set Local Reminder';
        remBtn.setAttribute('aria-pressed', String(active));
      };
      sync();
      remBtn.addEventListener('click', () => {
        const added = toggleContestReminder(c.id);
        showToast(added ? `Reminder saved for ${c.title}.` : `Removed reminder for ${c.title}.`, added ? 'success' : 'info');
        sync();
      });

      gridEl.appendChild(
        h('article', { className: 'glass-card feature-card' }, [
          h('div', { className: 'feature-card-top' }, [
            h('span', { className: 'badge badge-purple', text: c.badge }),
            h('span', { className: 'badge badge-phase', text: c.category })
          ]),
          h('h3', { className: 'feature-title', text: c.title }),
          h('p', { className: 'feature-desc', text: c.description }),
          h('div', { className: 'mini-stat-row' }, [
            h('div', { className: 'mini-stat' }, [h('strong', { text: c.duration }), h('span', { text: 'Duration' })]),
            h('div', { className: 'mini-stat' }, [h('strong', { text: `${c.problems}` }), h('span', { text: 'Problems' })]),
            h('div', { className: 'mini-stat' }, [h('strong', { text: c.difficulty.split(' ')[0] }), h('span', { text: 'Range' })])
          ]),
          h('div', { className: 'contest-card-footer' }, [
            h('span', { className: 'mono', style: { fontSize: '0.76rem', color: 'var(--text-muted)' }, text: c.schedule }),
            remBtn
          ])
        ])
      );
    });
  };

  if (filterEl) {
    const renderPills = () => {
      clear(filterEl);
      categories.forEach((cat) => {
        filterEl.appendChild(
          h('button', {
            type: 'button',
            className: `filter-pill${activeCategory === cat ? ' active' : ''}`,
            text: cat,
            onClick: () => {
              activeCategory = cat;
              renderPills();
              renderGrid();
            }
          })
        );
      });
    };
    renderPills();
  }

  renderGrid();
  initAnimations();
}

// Auto-run only when loaded as the standalone Contests page
if (document.body.dataset.page === 'contests') {
  initContestsPage();
}
