/**
 * Structured Learning Paths, Course Progress Tracking & Interactive Quiz System
 * (`pages/learning.html`).
 */

import { isAuthenticated } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

async function loadPaths(grid) {
  try {
    const res = await apiFetch('/api/learning/paths');
    const paths = res.paths || [];
    clear(grid);

    paths.forEach((track) => {
      const doneSet = new Set(track.completedModules || []);
      const checklist = h(
        'div',
        { className: 'contest-list' },
        (track.syllabus || []).map((modTitle) => {
          const checked = doneSet.has(modTitle);
          return h('label', { className: `contest-row${checked ? ' notif-unread' : ''}`, style: { cursor: 'pointer' } }, [
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '0.65rem' } }, [
              h('input', {
                type: 'checkbox',
                checked,
                onChange: async (e) => {
                  if (!isAuthenticated()) {
                    e.target.checked = !e.target.checked;
                    showToast('Sign in to save your learning path progress.', 'info');
                    return;
                  }
                  try {
                    await apiFetch(`/api/learning/paths/${track.id}/toggle-module`, {
                      method: 'POST',
                      body: JSON.stringify({ moduleTitle: modTitle })
                    });
                    loadPaths(grid);
                  } catch (err) {
                    e.target.checked = !e.target.checked;
                    showToast(err.message, 'info');
                  }
                }
              }),
              h('span', { style: { fontSize: '0.88rem' }, text: modTitle })
            ]),
            checked ? h('span', { className: 'badge badge-live', text: 'Done' }) : null
          ]);
        })
      );

      grid.appendChild(
        h('article', { className: 'glass-card panel-card' }, [
          h('div', { className: 'panel-head' }, [
            h('div', {}, [
              h('h3', { text: track.title }),
              h('p', { text: `${track.level} · ${track.description}` })
            ]),
            h('span', { className: 'badge badge-purple', text: `${track.userProgressPct || 0}%` })
          ]),
          h('div', { className: 'track-progress-bar' }, [
            h('div', { className: 'track-progress-fill', style: { width: `${track.userProgressPct || 0}%` } })
          ]),
          checklist
        ])
      );
    });
  } catch (err) {
    clear(grid).appendChild(
      h('p', { className: 'muted-note', text: `Start the backend server to track learning paths (${err.message}).` })
    );
  }
}

async function loadQuizzes(container, filterWrap, activeTopic = 'All') {
  try {
    const query = activeTopic !== 'All' ? `?topic=${encodeURIComponent(activeTopic)}` : '';
    const res = await apiFetch(`/api/learning/quizzes${query}`);
    const questions = res.questions || [];
    const topics = ['All', ...(res.topics || [])];

    if (filterWrap) {
      clear(filterWrap);
      topics.forEach((t) => {
        filterWrap.appendChild(
          h('button', {
            type: 'button',
            className: `filter-pill${t === activeTopic ? ' active' : ''}`,
            text: t,
            onClick: () => loadQuizzes(container, filterWrap, t)
          })
        );
      });
    }

    clear(container);
    if (questions.length === 0) {
      container.appendChild(
        h('p', {
          className: 'muted-note',
          text: 'No quiz questions found yet. An Admin can create MCQ & coding quiz questions from the Admin Dashboard.'
        })
      );
      return;
    }

    const selections = new Map();
    const form = h('form', { className: 'contest-list' });

    questions.forEach((q, idx) => {
      const optionsEl = h(
        'div',
        { className: 'contest-list', style: { marginTop: '0.5rem' } },
        q.options.map((opt, optIdx) =>
          h('label', { className: 'contest-row', style: { cursor: 'pointer', padding: '0.6rem 0.85rem' } }, [
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '0.6rem' } }, [
              h('input', {
                type: 'radio',
                name: `q_${q._id}`,
                value: String(optIdx),
                onChange: () => selections.set(q._id, optIdx)
              }),
              h('span', { style: { fontSize: '0.88rem' }, text: opt })
            ])
          ])
        )
      );

      form.appendChild(
        h('div', { style: { padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', background: 'rgba(9,12,26,0.55)' } }, [
          h('div', { className: 'modal-meta-row', style: { marginBottom: '0.45rem' } }, [
            h('span', { className: 'badge badge-purple', text: `Q${idx + 1}` }),
            h('span', { className: 'badge badge-phase', text: q.topic }),
            h('span', { className: `badge badge-${q.difficulty.toLowerCase()}`, text: q.difficulty })
          ]),
          h('strong', { style: { display: 'block', marginBottom: '0.35rem' }, text: q.question }),
          q.codeSnippet ? h('pre', { className: 'example-box', text: q.codeSnippet }) : null,
          optionsEl
        ])
      );
    });

    const resultBox = h('div', { hidden: true });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAuthenticated()) {
        showToast('Sign in to submit quizzes and earn XP.', 'info');
        return;
      }
      const answers = [...selections.entries()].map(([questionId, selectedIndex]) => ({ questionId, selectedIndex }));
      if (answers.length === 0) {
        showToast('Select at least one answer first.', 'info');
        return;
      }
      try {
        const out = await apiFetch('/api/learning/quizzes/submit', {
          method: 'POST',
          body: JSON.stringify({ answers, topic: activeTopic })
        });
        resultBox.hidden = false;
        clear(resultBox).appendChild(
          h('div', { className: 'notice-banner', style: { marginTop: '0.75rem' } }, [
            h('span', { className: 'badge badge-live', text: `${out.attempt.score}/${out.attempt.total} (${out.attempt.percentage}%)` }),
            h('span', { text: `Earned +${out.attempt.xpEarned} XP saved to MongoDB!` })
          ])
        );
        showToast(`Quiz graded: ${out.attempt.score}/${out.attempt.total}!`, 'success');
      } catch (err) {
        showToast(err.message, 'info');
      }
    });

    form.append(
      h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' } }, [
        h('button', { type: 'submit', className: 'btn btn-primary', text: 'Submit Quiz Answers' })
      ]),
      resultBox
    );
    container.appendChild(form);
  } catch (err) {
    clear(container).appendChild(h('p', { className: 'muted-note', text: `Could not load quizzes (${err.message}).` }));
  }
}

async function initLearningPage() {
  initModalSystem();
  await Promise.all([renderNavbar('learning'), renderFooter()]);
  await Promise.all([
    loadPaths(document.getElementById('learning-paths-grid')),
    loadQuizzes(document.getElementById('quiz-container'), document.getElementById('quiz-filters'))
  ]);
  initAnimations();
}

initLearningPage();
