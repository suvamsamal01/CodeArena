/**
 * Developer Profile Module (`pages/profile.html`).
 * Displays Google profile photo, name, email, MongoDB stats/streak/solved
 * problems, and saves profile edits persistently via `PATCH /api/auth/me`.
 */

import { loadLanguages, loadProblems } from '../core/data-loader.js';
import { getCurrentUser, isAuthenticated, refreshMe } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { getState, updateProfile, resetLocalProgress, subscribe } from '../core/store.js';
import { resolveLink } from '../core/config.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

function renderProfileSummary(problems, serverUser) {
  const state = getState();
  const { profile, solvedIds, bookmarkedIds, contestReminders } = state;

  const avatarEl = document.getElementById('profile-avatar');
  const nameEl = document.getElementById('profile-display-name');
  const handleEl = document.getElementById('profile-handle-label');
  const bioEl = document.getElementById('profile-bio-label');
  const statsEl = document.getElementById('profile-stats');
  const solvedWrap = document.getElementById('profile-solved-list');

  const authUser = serverUser || (isAuthenticated() ? getCurrentUser() : null);
  const shownName = authUser?.name || profile.displayName;
  const shownHandle = authUser?.handle || profile.handle;

  if (avatarEl) {
    if (authUser?.photoURL) {
      clear(avatarEl).appendChild(
        h('img', {
          src: authUser.photoURL,
          alt: shownName,
          style: { width: '100%', height: '100%', borderRadius: 'inherit', objectFit: 'cover' },
          referrerpolicy: 'no-referrer'
        })
      );
    } else {
      const initials = (shownName || 'CA')
        .split(/\s+/)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() || '')
        .join('');
      avatarEl.textContent = initials || 'CA';
    }
  }
  if (nameEl) nameEl.textContent = shownName;
  if (handleEl) handleEl.textContent = authUser?.email ? `@${shownHandle} · ${authUser.email}` : `@${shownHandle}`;
  if (bioEl) bioEl.textContent = authUser?.bio ?? profile.bio;

  const solvedCount = serverUser ? (serverUser.solvedProblems?.length || 0) : solvedIds.length;
  const points = serverUser?.score ?? solvedCount * 100;
  const streak = serverUser?.streak?.current ?? 0;

  if (statsEl) {
    clear(statsEl).append(
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${solvedCount}` }), h('span', { text: 'Solved' })]),
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${points}` }), h('span', { text: 'Points' })]),
      h('div', { className: 'mini-stat' }, [h('strong', { text: `${streak}d` }), h('span', { text: `Streak · ${bookmarkedIds.length}★ · ${contestReminders.length}⏰` })])
    );
  }

  if (solvedWrap) {
    clear(solvedWrap);
    const serverSolved = Array.isArray(serverUser?.solvedProblems) ? serverUser.solvedProblems : [];
    const displaySolved = serverSolved.length > 0
      ? serverSolved.map((p) => ({
          id: p.code || p.slug,
          title: p.title,
          meta: `${p.difficulty}${p.points ? ` · ${p.points} pts` : ''}`
        }))
      : problems
          .filter((p) => solvedIds.includes(p.id))
          .map((p) => ({
            id: p.id,
            title: p.title,
            meta: `${p.difficulty} · ${(p.topics || []).join(', ')}`
          }));

    if (displaySolved.length === 0) {
      solvedWrap.appendChild(
        h('div', { className: 'empty-state' }, [
          h('p', { text: 'You have not solved a problem yet.' }),
          h('a', { href: resolveLink('pages/practice.html#sandbox'), className: 'btn btn-primary btn-sm', text: 'Go to Practice' })
        ])
      );
    } else {
      displaySolved.forEach((p) => {
        solvedWrap.appendChild(
          h('div', { className: 'contest-row' }, [
            h('div', { className: 'contest-info' }, [
              h('strong', { text: `${p.id} · ${p.title}` }),
              h('span', { text: p.meta })
            ]),
            h('span', { className: 'badge badge-live', text: 'Accepted' })
          ])
        );
      });
    }
  }
}

async function initProfilePage() {
  initModalSystem();
  await Promise.all([renderNavbar('profile'), renderFooter()]);
  const [languages, problems] = await Promise.all([loadLanguages(), loadProblems()]);

  let serverUser = null;
  if (isAuthenticated()) {
    serverUser = await refreshMe();
  }

  const form = document.getElementById('profile-form');
  const nameInput = document.getElementById('prof-name');
  const handleInput = document.getElementById('prof-handle');
  const bioInput = document.getElementById('prof-bio');
  const langSelect = document.getElementById('prof-lang');
  const goalInput = document.getElementById('prof-goal');
  const resetBtn = document.getElementById('prof-reset-btn');

  if (langSelect) {
    clear(langSelect);
    languages.forEach((l) => langSelect.appendChild(h('option', { value: l.id, text: l.label })));
  }

  const hydrateForm = () => {
    const { profile } = getState();
    const u = serverUser || (isAuthenticated() ? getCurrentUser() : null);
    if (nameInput) nameInput.value = u?.name || profile.displayName;
    if (handleInput) {
      handleInput.value = u?.handle || profile.handle;
      if (serverUser) handleInput.readOnly = true;
    }
    if (bioInput) bioInput.value = u?.bio ?? profile.bio;
    if (langSelect) langSelect.value = u?.preferredLanguage || profile.preferredLanguage;
    if (goalInput) goalInput.value = profile.dailyGoal;
  };

  hydrateForm();
  renderProfileSummary(problems, serverUser);
  subscribe(() => renderProfileSummary(problems, serverUser));

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const displayName = nameInput.value.trim() || 'Arena Explorer';
    const handle = handleInput.value.trim().replace(/[^a-zA-Z0-9_-]/g, '') || 'local_coder';
    const bio = bioInput.value.trim();
    const preferredLanguage = langSelect.value;
    const dailyGoal = Math.max(1, Math.min(20, Number(goalInput.value) || 2));

    updateProfile({ displayName, handle, bio, preferredLanguage, dailyGoal });

    if (isAuthenticated()) {
      try {
        const res = await apiFetch('/api/auth/me', {
          method: 'PATCH',
          body: JSON.stringify({
            name: displayName,
            bio,
            preferredLanguage: ['javascript', 'python', 'cpp', 'java'].includes(preferredLanguage)
              ? preferredLanguage
              : 'javascript'
          })
        });
        serverUser = res.user;
        await refreshMe();
        renderProfileSummary(problems, serverUser);
        showToast('Profile saved to MongoDB!', 'success');
        return;
      } catch (err) {
        showToast(`Saved locally (${err.message}).`, 'info');
        return;
      }
    }

    handleInput.value = handle;
    showToast('Profile preferences saved locally in your browser.', 'success');
  });

  resetBtn?.addEventListener('click', () => {
    resetLocalProgress();
    hydrateForm();
    showToast('Local cache reset.', 'info');
  });

  initAnimations();
}

initProfilePage();
