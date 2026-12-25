/**
 * Complete RBAC Admin Dashboard Module (`pages/admin.html`).
 * Requires authenticated user with `role === 'admin'`.
 */

import { requireAuth, getCurrentUser } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

async function initAdminPage() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('admin'), renderFooter()]);

  const gate = document.getElementById('admin-gate');
  const content = document.getElementById('admin-content');
  const user = getCurrentUser();

  if (!user || user.role !== 'admin') {
    if (gate) gate.hidden = false;
    if (content) content.hidden = true;
    return;
  }

  try {
    const [analyticsRes, usersRes] = await Promise.all([
      apiFetch('/api/admin/analytics'),
      apiFetch('/api/admin/users')
    ]);
    const a = analyticsRes.analytics;
    const kpis = document.getElementById('admin-kpis');
    clear(kpis).append(
      h('article', { className: 'glass-card kpi-card' }, [h('span', { className: 'kpi-label', text: 'Users' }), h('strong', { className: 'kpi-value gradient-text', text: String(a.usersCount) })]),
      h('article', { className: 'glass-card kpi-card' }, [h('span', { className: 'kpi-label', text: 'Problems' }), h('strong', { className: 'kpi-value gradient-text', text: String(a.problemsCount) })]),
      h('article', { className: 'glass-card kpi-card' }, [h('span', { className: 'kpi-label', text: 'Submissions' }), h('strong', { className: 'kpi-value gradient-text', text: String(a.submissionsCount) })]),
      h('article', { className: 'glass-card kpi-card' }, [h('span', { className: 'kpi-label', text: 'Contests' }), h('strong', { className: 'kpi-value gradient-text', text: String(a.contestsCount) })])
    );

    const usersList = document.getElementById('admin-users-list');
    clear(usersList);
    (usersRes.users || []).slice(0, 25).forEach((u) => {
      usersList.appendChild(
        h('div', { className: 'contest-row' }, [
          h('div', { className: 'contest-info' }, [
            h('strong', { text: `${u.name} (@${u.handle})` }),
            h('span', { text: `${u.email} · Solved: ${u.solvedProblems?.length || 0}` })
          ]),
          h('span', { className: `badge ${u.role === 'admin' ? 'badge-purple' : 'badge-phase'}`, text: u.role })
        ])
      );
    });
  } catch (err) {
    showToast(err.message, 'info');
  }

  document.getElementById('admin-quiz-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const options = document
      .getElementById('qz-options')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await apiFetch('/api/learning/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('qz-title').value.trim(),
          topic: document.getElementById('qz-topic').value.trim(),
          question: document.getElementById('qz-question').value.trim(),
          options,
          correctIndex: Number(document.getElementById('qz-correct').value) || 0,
          difficulty: document.getElementById('qz-diff').value
        })
      });
      e.target.reset();
      showToast('Quiz question added to MongoDB!', 'success');
    } catch (err) {
      showToast(err.message, 'info');
    }
  });

  initAnimations();
}

initAdminPage();
