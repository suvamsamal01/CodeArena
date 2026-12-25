/**
 * Filterable & searchable curated problems preview table.
 */

import { PREVIEW_PROBLEMS } from '../data/landing-data.js';
import { openProblemModal } from './modal.js';

export function initProblemsPreview({ onLoadSandbox }) {
  const tbody = document.getElementById('problems-tbody');
  const emptyEl = document.getElementById('problems-empty');
  const countEl = document.getElementById('problems-count');
  const searchInput = document.getElementById('problem-search');
  const filterWrap = document.getElementById('difficulty-filters');

  if (!tbody || !filterWrap) return;

  let currentDifficulty = 'All';
  let currentQuery = '';

  const render = () => {
    const query = currentQuery.trim().toLowerCase();
    const filtered = PREVIEW_PROBLEMS.filter((p) => {
      const matchDiff = currentDifficulty === 'All' || p.difficulty === currentDifficulty;
      const matchQuery =
        !query ||
        p.title.toLowerCase().includes(query) ||
        p.id.toLowerCase().includes(query) ||
        p.topics.some((t) => t.toLowerCase().includes(query));
      return matchDiff && matchQuery;
    });

    tbody.innerHTML = '';
    emptyEl.hidden = filtered.length > 0;
    countEl.textContent = `Showing ${filtered.length} of ${PREVIEW_PROBLEMS.length} preview problems`;

    filtered.forEach((problem) => {
      const tr = document.createElement('tr');

      const tdId = document.createElement('td');
      tdId.className = 'problem-id';
      tdId.textContent = problem.id;

      const tdTitle = document.createElement('td');
      const titleWrap = document.createElement('div');
      titleWrap.className = 'problem-title-cell';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = problem.title;
      titleWrap.appendChild(titleSpan);
      if (problem.sandboxId) {
        const liveBadge = document.createElement('span');
        liveBadge.className = 'badge badge-live';
        liveBadge.textContent = 'Live JS';
        titleWrap.appendChild(liveBadge);
      }
      tdTitle.appendChild(titleWrap);

      const tdTopics = document.createElement('td');
      const tagsDiv = document.createElement('div');
      tagsDiv.className = 'problem-tags';
      problem.topics.forEach((topic) => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = topic;
        tagsDiv.appendChild(tag);
      });
      tdTopics.appendChild(tagsDiv);

      const tdDiff = document.createElement('td');
      const diffBadge = document.createElement('span');
      diffBadge.className = `badge badge-${problem.difficulty.toLowerCase()}`;
      diffBadge.textContent = problem.difficulty;
      tdDiff.appendChild(diffBadge);

      const tdTime = document.createElement('td');
      tdTime.className = 'mono';
      tdTime.style.fontSize = '0.82rem';
      tdTime.style.color = 'var(--text-secondary)';
      tdTime.textContent = problem.targetTime;

      const tdAction = document.createElement('td');
      tdAction.style.textAlign = 'right';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = problem.sandboxId ? 'btn btn-outline-glow btn-sm' : 'btn btn-secondary btn-sm';
      btn.textContent = problem.sandboxId ? 'Inspect / Run' : 'Quick View';
      btn.addEventListener('click', () => openProblemModal(problem, onLoadSandbox));
      tdAction.appendChild(btn);

      tr.append(tdId, tdTitle, tdTopics, tdDiff, tdTime, tdAction);
      tbody.appendChild(tr);
    });
  };

  filterWrap.addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    currentDifficulty = pill.getAttribute('data-difficulty') || 'All';
    filterWrap.querySelectorAll('.filter-pill').forEach((el) => {
      el.classList.toggle('active', el === pill);
    });
    render();
  });

  searchInput?.addEventListener('input', () => {
    currentQuery = searchInput.value;
    render();
  });

  render();
}
