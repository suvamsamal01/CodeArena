/**
 * Reusable accessible modal component.
 * Reads Phase Preview modal metadata dynamically from `data/config/phase-modals.json`,
 * supports Problem Quick View (with Bookmark toggle & Solved indicator), and
 * Track Syllabus modals.
 */

import { loadPhaseModals } from '../core/data-loader.js';
import { resolveLink } from '../core/config.js';
import { h, icon, clear } from '../core/dom.js';
import { getState, setReleaseEmail, isBookmarked, toggleBookmark, isSolved } from '../core/store.js';
import { showToast } from './toast.js';

let lastFocusedElement = null;
let phaseModalsCache = null;

function ensureModalDOM() {
  let overlay = document.getElementById('modal-overlay');
  if (overlay) {
    return {
      overlay,
      title: document.getElementById('modal-title'),
      body: document.getElementById('modal-body'),
      footer: document.getElementById('modal-footer'),
      closeBtn: document.getElementById('modal-close')
    };
  }

  const closeBtn = h(
    'button',
    { type: 'button', className: 'modal-close', id: 'modal-close', 'aria-label': 'Close modal' },
    icon('close', { size: 18 })
  );
  const title = h('h3', { className: 'modal-title', id: 'modal-title', text: 'Modal Title' });
  const body = h('div', { className: 'modal-body', id: 'modal-body' });
  const footer = h('div', { className: 'modal-footer', id: 'modal-footer' });
  const dialog = h(
    'div',
    { className: 'modal-dialog', id: 'modal-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title' },
    [h('div', { className: 'modal-header' }, [h('div', {}, [title]), closeBtn]), body, footer]
  );

  overlay = h('div', { className: 'modal-overlay', id: 'modal-overlay', 'aria-hidden': 'true' }, [dialog]);
  document.body.appendChild(overlay);
  return { overlay, title, body, footer, closeBtn };
}

export function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay || !overlay.classList.contains('open')) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

export function openModal({ title, bodyEl, footerButtons = [] }) {
  const { overlay, title: titleEl, body, footer, closeBtn } = ensureModalDOM();
  lastFocusedElement = document.activeElement;
  titleEl.textContent = title;
  clear(body).appendChild(bodyEl);
  clear(footer);

  footerButtons.forEach((btnCfg) => {
    const btn = h('button', {
      type: 'button',
      className: `btn ${btnCfg.className || 'btn-secondary'} btn-sm`,
      text: btnCfg.label,
      onClick: () => {
        if (btnCfg.onClick) btnCfg.onClick();
        if (btnCfg.close !== false) closeModal();
      }
    });
    footer.appendChild(btn);
  });

  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  closeBtn?.focus();
}

export async function openPhaseModal(key) {
  if (!phaseModalsCache) {
    try {
      phaseModalsCache = await loadPhaseModals();
    } catch {
      phaseModalsCache = {};
    }
  }
  const data = phaseModalsCache[key] || phaseModalsCache.dashboard || {
    badge: 'Roadmap Module',
    title: 'Upcoming Module',
    summary: 'This module is tracked on the CodeArena roadmap.',
    tiles: []
  };

  const wrap = h('div', {}, [
    h('div', { className: 'modal-meta-row' }, [h('span', { className: 'badge badge-purple', text: data.badge })]),
    h('p', { text: data.summary }),
    h(
      'div',
      { className: 'phase-info-grid' },
      (data.tiles || []).map((t) =>
        h('div', { className: 'phase-info-tile' }, [
          h('strong', { text: t.label }),
          h('span', { text: t.value })
        ])
      )
    )
  ]);

  if (data.showEmailForm) {
    const saved = getState().releaseEmail;
    const input = h('input', {
      type: 'email',
      className: 'waitlist-input',
      placeholder: 'you@example.com',
      required: true,
      value: saved || '',
      'aria-label': 'Email address for local release note'
    });
    const submitBtn = h('button', {
      type: 'submit',
      className: 'btn btn-primary btn-sm',
      text: saved ? 'Update Saved Email' : 'Save Locally'
    });
    const helper = h('p', {
      style: { marginTop: '0.55rem', fontSize: '0.78rem', color: 'var(--text-muted)' },
      text: saved
        ? `Saved locally in this browser for ${saved}. No data leaves your device.`
        : 'Stored only in localStorage — no external server is called.'
    });

    const form = h('form', {
      className: 'waitlist-form',
      onSubmit: (e) => {
        e.preventDefault();
        const val = input.value.trim();
        if (!val || !val.includes('@')) {
          showToast('Please enter a valid email address.', 'info');
          return;
        }
        setReleaseEmail(val);
        helper.textContent = `Saved locally in this browser for ${val}. No data leaves your device.`;
        submitBtn.textContent = 'Update Saved Email';
        showToast('Reminder email saved locally in your browser.', 'success');
      }
    }, [input, submitBtn]);

    wrap.appendChild(h('div', { className: 'modal-section-label', text: 'Save a local release reminder (browser only)' }));
    wrap.appendChild(form);
    wrap.appendChild(helper);
  }

  const footerButtons = [
    {
      label: 'Platform Modules',
      className: 'btn-secondary',
      onClick: () => { window.location.href = resolveLink('pages/roadmap.html'); }
    }
  ];

  if (data.primaryAction) {
    footerButtons.push({
      label: data.primaryAction.label,
      className: 'btn-primary',
      onClick: () => { window.location.href = resolveLink(data.primaryAction.href); }
    });
  } else {
    footerButtons.push({
      label: 'Try Live Sandbox',
      className: 'btn-primary',
      onClick: () => { window.location.href = resolveLink('pages/practice.html#sandbox'); }
    });
  }

  openModal({ title: data.title, bodyEl: wrap, footerButtons });
}

export function openProblemModal(problem, { onLoadSandbox, onStateChange } = {}) {
  const solved = isSolved(problem.id);
  const metaRow = h('div', { className: 'modal-meta-row' }, [
    h('span', { className: 'badge badge-phase', text: problem.id }),
    h('span', { className: `badge badge-${problem.difficulty.toLowerCase()}`, text: problem.difficulty }),
    h('span', { className: 'badge badge-purple', text: `Target: ${problem.targetTime}` }),
    solved ? h('span', { className: 'badge badge-live', text: 'Solved' }) : null,
    ...(problem.topics || []).map((t) => h('span', { className: 'tag', text: t }))
  ]);

  const hintBox = h('div', {
    className: 'example-box',
    hidden: true,
    style: { marginTop: '0.65rem', borderColor: 'rgba(168, 85, 247, 0.35)' },
    text: problem.hint || 'Break down the problem constraints and trace small test cases first.'
  });

  const hintBtn = h('button', {
    type: 'button',
    className: 'btn btn-outline-glow btn-sm',
    style: { marginTop: '1.1rem' },
    text: 'Show Approach Hint',
    onClick: () => {
      hintBox.hidden = !hintBox.hidden;
      hintBtn.textContent = hintBox.hidden ? 'Show Approach Hint' : 'Hide Approach Hint';
    }
  });

  const bmBtn = h('button', {
    type: 'button',
    className: 'btn btn-secondary btn-sm',
    style: { marginTop: '1.1rem', marginLeft: '0.5rem' },
    text: isBookmarked(problem.id) ? 'Bookmarked ✓' : 'Bookmark',
    onClick: () => {
      const added = toggleBookmark(problem.id);
      bmBtn.textContent = added ? 'Bookmarked ✓' : 'Bookmark';
      showToast(added ? `Bookmarked ${problem.title}.` : `Removed bookmark for ${problem.title}.`, added ? 'success' : 'info');
      onStateChange?.();
    }
  });

  const wrap = h('div', {}, [
    metaRow,
    h('p', { text: problem.description }),
    h('div', { className: 'modal-section-label', text: 'Examples' }),
    ...(problem.examples || []).map((ex) => h('pre', { className: 'example-box', text: ex })),
    h('div', { className: 'modal-section-label', text: 'Constraints' }),
    h('ul', { className: 'bullet-list' }, (problem.constraints || []).map((c) => h('li', { text: c }))),
    h('div', {}, [hintBtn, bmBtn]),
    hintBox
  ]);

  const footerButtons = [{ label: 'Close', className: 'btn-secondary' }];
  if (problem.sandboxId) {
    footerButtons.push({
      label: 'Load in Live Sandbox',
      className: 'btn-primary',
      onClick: () => {
        if (typeof onLoadSandbox === 'function') {
          onLoadSandbox(problem.sandboxId);
        } else {
          window.location.href = resolveLink(`pages/practice.html?problem=${encodeURIComponent(problem.sandboxId)}#sandbox`);
        }
      }
    });
  } else {
    footerButtons.push({
      label: 'Open Multi-Language Playground',
      className: 'btn-outline-glow',
      onClick: () => { window.location.href = resolveLink('pages/playground.html'); }
    });
  }

  openModal({ title: problem.title, bodyEl: wrap, footerButtons });
}

export function openTrackModal(track) {
  const wrap = h('div', {}, [
    h('div', { className: 'modal-meta-row' }, [
      h('span', { className: 'badge badge-purple', text: track.level }),
      h('span', { className: 'badge badge-phase', text: track.count })
    ]),
    h('p', { text: track.description }),
    h('div', { className: 'modal-section-label', text: 'Core Syllabus Topics' }),
    h('ul', { className: 'bullet-list' }, (track.syllabus || []).map((item) => h('li', { text: item })))
  ]);

  openModal({
    title: track.title,
    bodyEl: wrap,
    footerButtons: [
      { label: 'Close', className: 'btn-secondary' },
      {
        label: 'Open Practice Library',
        className: 'btn-primary',
        onClick: () => { window.location.href = resolveLink('pages/practice.html'); }
      }
    ]
  });
}

let modalListenersBound = false;

export function initModalSystem() {
  const { overlay, closeBtn } = ensureModalDOM();
  if (modalListenersBound) return;
  modalListenersBound = true;

  closeBtn?.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) {
      closeModal();
    }
  });
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-phase-modal]');
    if (!trigger) return;
    openPhaseModal(trigger.getAttribute('data-open-phase-modal'));
  });
}
