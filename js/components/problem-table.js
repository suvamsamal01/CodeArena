/**
 * Reusable filterable & searchable Problem Table component.
 * Shared across Landing Page (`index.html`) and Practice (`pages/practice.html`).
 * Supports difficulty filters, optional topic filter, live search, Bookmark
 * toggling, Solved status badges, and Problem Quick-View modal.
 */

import { h, icon, clear } from '../core/dom.js';
import { isSolved, isBookmarked, toggleBookmark } from '../core/store.js';
import { openProblemModal } from './modal.js';
import { showToast } from './toast.js';

export function mountProblemTable(container, problems, {
  showTopicFilter = false,
  showStatusFilter = false,
  showBookmarks = true,
  onLoadSandbox = null,
  onStateChange = null
} = {}) {
  if (!container) return;

  let currentDifficulty = 'All';
  let currentTopic = 'All';
  let currentStatus = 'All';
  let currentQuery = '';

  const topics = ['All', ...new Set(problems.flatMap((p) => p.topics || []))];

  const diffGroup = h('div', { className: 'filter-group', role: 'group', 'aria-label': 'Filter by difficulty' });
  const difficulties = ['All', 'Easy', 'Medium', 'Hard'];

  const searchInput = h('input', {
    type: 'search',
    className: 'search-input',
    placeholder: 'Search title, ID, or topic...'
  });

  const extraFilters = h('div', { className: 'filter-group' });
  let topicSelect = null;
  let statusSelect = null;

  if (showTopicFilter) {
    topicSelect = h(
      'select',
      { className: 'arena-lang-select filter-select', 'aria-label': 'Filter by topic', onChange: () => { currentTopic = topicSelect.value; renderRows(); } },
      topics.map((t) => h('option', { value: t, text: t === 'All' ? 'All Topics' : t }))
    );
    extraFilters.appendChild(topicSelect);
  }

  if (showStatusFilter) {
    statusSelect = h(
      'select',
      { className: 'arena-lang-select filter-select', 'aria-label': 'Filter by status', onChange: () => { currentStatus = statusSelect.value; renderRows(); } },
      [
        h('option', { value: 'All', text: 'All Status' }),
        h('option', { value: 'Solved', text: 'Solved' }),
        h('option', { value: 'Unsolved', text: 'Unsolved' }),
        h('option', { value: 'Bookmarked', text: 'Bookmarked' }),
        h('option', { value: 'Live', text: 'Live JS Only' })
      ]
    );
    extraFilters.appendChild(statusSelect);
  }

  const controls = h('div', { className: 'problems-controls' }, [
    diffGroup,
    extraFilters.childElementCount ? extraFilters : null,
    h('div', { className: 'search-box' }, [
      icon('search', { size: 16 }),
      h('label', { className: 'sr-only', text: 'Search problems' }),
      searchInput
    ])
  ]);

  const tbody = h('tbody');
  const emptyEl = h('div', {
    className: 'problems-empty',
    hidden: true,
    text: 'No matching problems found. Try clearing your filters or search query.'
  });
  const countEl = h('span', { className: 'problems-count' });

  const tableCard = h('div', { className: 'glass-card' }, [
    h('div', { className: 'problems-table-wrap' }, [
      h('table', { className: 'problems-table' }, [
        h('thead', {}, [
          h('tr', {}, [
            h('th', { style: { width: '82px' }, text: 'ID' }),
            h('th', { text: 'Problem' }),
            h('th', { text: 'Topics' }),
            h('th', { style: { width: '110px' }, text: 'Difficulty' }),
            h('th', { style: { width: '110px' }, text: 'Target' }),
            h('th', { style: { width: showBookmarks ? '195px' : '155px', textAlign: 'right' }, text: 'Action' })
          ])
        ]),
        tbody
      ])
    ]),
    emptyEl
  ]);

  const footerNote = h('div', { className: 'problems-footer-note' }, [
    countEl,
    h('button', {
      type: 'button',
      className: 'btn btn-outline-glow btn-sm',
      'data-open-phase-modal': 'problems',
      text: 'How Problems Are Loaded (JSON)'
    })
  ]);

  clear(container).append(controls, tableCard, footerNote);

  const renderDiffPills = () => {
    clear(diffGroup);
    difficulties.forEach((d) => {
      diffGroup.appendChild(
        h('button', {
          type: 'button',
          className: `filter-pill${currentDifficulty === d ? ' active' : ''}`,
          text: d === 'All' ? 'All Levels' : d,
          onClick: () => {
            currentDifficulty = d;
            renderDiffPills();
            renderRows();
          }
        })
      );
    });
  };

  const renderRows = () => {
    const q = currentQuery.trim().toLowerCase();
    const filtered = problems.filter((p) => {
      const matchDiff = currentDifficulty === 'All' || p.difficulty === currentDifficulty;
      const matchTopic = currentTopic === 'All' || (p.topics || []).includes(currentTopic);
      const matchStatus =
        currentStatus === 'All' ||
        (currentStatus === 'Solved' && isSolved(p.id)) ||
        (currentStatus === 'Unsolved' && !isSolved(p.id)) ||
        (currentStatus === 'Bookmarked' && isBookmarked(p.id)) ||
        (currentStatus === 'Live' && Boolean(p.sandboxId));
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.topics || []).some((t) => t.toLowerCase().includes(q));
      return matchDiff && matchTopic && matchStatus && matchQuery;
    });

    clear(tbody);
    emptyEl.hidden = filtered.length > 0;
    countEl.textContent = `Showing ${filtered.length} of ${problems.length} JSON-loaded problems`;

    filtered.forEach((problem) => {
      const solved = isSolved(problem.id);
      const bookmarked = isBookmarked(problem.id);

      const titleChildren = [h('span', { text: problem.title })];
      if (solved) titleChildren.push(h('span', { className: 'badge badge-live', text: 'Solved' }));
      else if (problem.sandboxId) titleChildren.push(h('span', { className: 'badge badge-purple', text: 'Live JS' }));

      const actions = [];
      if (showBookmarks) {
        actions.push(
          h('button', {
            type: 'button',
            className: `icon-action-btn${bookmarked ? ' active' : ''}`,
            'aria-label': bookmarked ? `Remove bookmark for ${problem.title}` : `Bookmark ${problem.title}`,
            title: bookmarked ? 'Bookmarked' : 'Bookmark problem',
            onClick: () => {
              const added = toggleBookmark(problem.id);
              showToast(added ? `Saved ${problem.title} to bookmarks.` : `Removed ${problem.title} from bookmarks.`, added ? 'success' : 'info');
              renderRows();
              onStateChange?.();
            }
          }, icon(bookmarked ? 'bookmark-filled' : 'bookmark', { size: 15 }))
        );
      }

      actions.push(
        h('button', {
          type: 'button',
          className: `btn ${problem.sandboxId ? 'btn-outline-glow' : 'btn-secondary'} btn-sm`,
          text: problem.sandboxId ? 'Inspect / Run' : 'Quick View',
          onClick: () => openProblemModal(problem, {
            onLoadSandbox,
            onStateChange: () => {
              renderRows();
              onStateChange?.();
            }
          })
        })
      );

      tbody.appendChild(
        h('tr', {}, [
          h('td', { className: 'problem-id', text: problem.id }),
          h('td', {}, [h('div', { className: 'problem-title-cell' }, titleChildren)]),
          h('td', {}, [h('div', { className: 'problem-tags' }, (problem.topics || []).map((t) => h('span', { className: 'tag', text: t })))]),
          h('td', {}, [h('span', { className: `badge badge-${problem.difficulty.toLowerCase()}`, text: problem.difficulty })]),
          h('td', { className: 'mono', style: { fontSize: '0.82rem', color: 'var(--text-secondary)' }, text: problem.targetTime }),
          h('td', { style: { textAlign: 'right' } }, [h('div', { className: 'row-actions' }, actions)])
        ])
      );
    });
  };

  searchInput.addEventListener('input', () => {
    currentQuery = searchInput.value;
    renderRows();
  });

  renderDiffPills();
  renderRows();

  return { refresh: renderRows };
}
