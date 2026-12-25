/**
 * Reusable accessible modal manager.
 * Handles Escape key, backdrop click, focus restoration, and domain-specific
 * modals (Phase Preview, Problem Quick View, Track Syllabus).
 */

import { PHASE_MODAL_CONTENT } from '../data/landing-data.js';
import { showToast } from './toast.js';

const STORAGE_UPDATES_KEY = 'codearena_release_email';

let lastFocusedElement = null;

function getElements() {
  return {
    overlay: document.getElementById('modal-overlay'),
    title: document.getElementById('modal-title'),
    body: document.getElementById('modal-body'),
    footer: document.getElementById('modal-footer'),
    closeBtn: document.getElementById('modal-close')
  };
}

export function closeModal() {
  const { overlay } = getElements();
  if (!overlay || !overlay.classList.contains('open')) return;
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

export function openModal({ title, bodyEl, footerButtons = [] }) {
  const { overlay, title: titleEl, body, footer, closeBtn } = getElements();
  if (!overlay) return;

  lastFocusedElement = document.activeElement;
  titleEl.textContent = title;
  body.innerHTML = '';
  body.appendChild(bodyEl);

  footer.innerHTML = '';
  footerButtons.forEach((btnCfg) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn ${btnCfg.className || 'btn-secondary'} btn-sm`;
    btn.textContent = btnCfg.label;
    btn.addEventListener('click', () => {
      if (btnCfg.onClick) btnCfg.onClick();
      if (btnCfg.close !== false) closeModal();
    });
    footer.appendChild(btn);
  });

  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  closeBtn?.focus();
}

export function openPhaseModal(key) {
  const data = PHASE_MODAL_CONTENT[key] || PHASE_MODAL_CONTENT.dashboard;
  const wrap = document.createElement('div');

  const meta = document.createElement('div');
  meta.className = 'modal-meta-row';
  meta.innerHTML = `<span class="badge badge-purple"></span>`;
  meta.querySelector('.badge').textContent = data.badge;
  wrap.appendChild(meta);

  const desc = document.createElement('p');
  desc.textContent = data.summary;
  wrap.appendChild(desc);

  const grid = document.createElement('div');
  grid.className = 'phase-info-grid';
  data.tiles.forEach((tile) => {
    const el = document.createElement('div');
    el.className = 'phase-info-tile';
    const strong = document.createElement('strong');
    strong.textContent = tile.label;
    const span = document.createElement('span');
    span.textContent = tile.value;
    el.append(strong, span);
    grid.appendChild(el);
  });
  wrap.appendChild(grid);

  if (data.showEmailForm) {
    const note = document.createElement('div');
    note.className = 'modal-section-label';
    note.textContent = 'Save a local release reminder (browser only)';
    wrap.appendChild(note);

    const saved = localStorage.getItem(STORAGE_UPDATES_KEY);
    const form = document.createElement('form');
    form.className = 'waitlist-form';

    const input = document.createElement('input');
    input.type = 'email';
    input.className = 'waitlist-input';
    input.placeholder = 'you@example.com';
    input.required = true;
    input.setAttribute('aria-label', 'Email address for local release note');
    if (saved) input.value = saved;

    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'btn btn-primary btn-sm';
    submit.textContent = saved ? 'Update Saved Email' : 'Save Locally';

    form.append(input, submit);
    const helper = document.createElement('p');
    helper.style.marginTop = '0.55rem';
    helper.style.fontSize = '0.78rem';
    helper.style.color = 'var(--text-muted)';
    helper.textContent = saved
      ? `Saved locally in this browser for ${saved}. No data leaves your device.`
      : 'Stored only in localStorage during Phase 1 — no external server is called.';

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val || !val.includes('@')) {
        showToast('Please enter a valid email address.', 'info');
        return;
      }
      localStorage.setItem(STORAGE_UPDATES_KEY, val);
      helper.textContent = `Saved locally in this browser for ${val}. No data leaves your device.`;
      submit.textContent = 'Update Saved Email';
      showToast('Reminder email saved locally in your browser.', 'success');
    });

    wrap.append(form, helper);
  }

  openModal({
    title: data.title,
    bodyEl: wrap,
    footerButtons: [
      {
        label: 'View 9-Phase Roadmap',
        className: 'btn-secondary',
        onClick: () => document.querySelector('#roadmap')?.scrollIntoView({ behavior: 'smooth' })
      },
      {
        label: 'Try Live Sandbox',
        className: 'btn-primary',
        onClick: () => document.querySelector('#live-arena')?.scrollIntoView({ behavior: 'smooth' })
      }
    ]
  });
}

export function openProblemModal(problem, onLoadSandbox) {
  const wrap = document.createElement('div');

  const meta = document.createElement('div');
  meta.className = 'modal-meta-row';
  const idBadge = document.createElement('span');
  idBadge.className = 'badge badge-phase';
  idBadge.textContent = problem.id;

  const diffBadge = document.createElement('span');
  diffBadge.className = `badge badge-${problem.difficulty.toLowerCase()}`;
  diffBadge.textContent = problem.difficulty;

  const timeBadge = document.createElement('span');
  timeBadge.className = 'badge badge-purple';
  timeBadge.textContent = `Target: ${problem.targetTime}`;

  meta.append(idBadge, diffBadge, timeBadge);
  problem.topics.forEach((t) => {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = t;
    meta.appendChild(tag);
  });
  wrap.appendChild(meta);

  const desc = document.createElement('p');
  desc.textContent = problem.description;
  wrap.appendChild(desc);

  const exLabel = document.createElement('div');
  exLabel.className = 'modal-section-label';
  exLabel.textContent = 'Examples';
  wrap.appendChild(exLabel);

  problem.examples.forEach((ex) => {
    const box = document.createElement('pre');
    box.className = 'example-box';
    box.textContent = ex;
    wrap.appendChild(box);
  });

  const conLabel = document.createElement('div');
  conLabel.className = 'modal-section-label';
  conLabel.textContent = 'Constraints';
  wrap.appendChild(conLabel);

  const conList = document.createElement('ul');
  conList.className = 'bullet-list';
  problem.constraints.forEach((c) => {
    const li = document.createElement('li');
    li.textContent = c;
    conList.appendChild(li);
  });
  wrap.appendChild(conList);

  const hintToggle = document.createElement('button');
  hintToggle.type = 'button';
  hintToggle.className = 'btn btn-outline-glow btn-sm';
  hintToggle.style.marginTop = '1.15rem';
  hintToggle.textContent = 'Show Approach Hint';

  const hintBox = document.createElement('div');
  hintBox.className = 'example-box';
  hintBox.style.marginTop = '0.65rem';
  hintBox.style.borderColor = 'rgba(168, 85, 247, 0.35)';
  hintBox.hidden = true;
  hintBox.textContent = problem.hint;

  hintToggle.addEventListener('click', () => {
    hintBox.hidden = !hintBox.hidden;
    hintToggle.textContent = hintBox.hidden ? 'Show Approach Hint' : 'Hide Approach Hint';
  });

  wrap.append(hintToggle, hintBox);

  const footerButtons = [{ label: 'Close', className: 'btn-secondary' }];
  if (problem.sandboxId && typeof onLoadSandbox === 'function') {
    footerButtons.push({
      label: 'Load in Live Sandbox',
      className: 'btn-primary',
      onClick: () => onLoadSandbox(problem.sandboxId)
    });
  } else {
    footerButtons.push({
      label: 'Available in Phase 4 Monaco IDE',
      className: 'btn-outline-glow',
      onClick: () => openPhaseModal('editor'),
      close: false
    });
  }

  openModal({
    title: problem.title,
    bodyEl: wrap,
    footerButtons
  });
}

export function openTrackModal(track) {
  const wrap = document.createElement('div');

  const meta = document.createElement('div');
  meta.className = 'modal-meta-row';
  const lvl = document.createElement('span');
  lvl.className = 'badge badge-purple';
  lvl.textContent = track.level;
  const cnt = document.createElement('span');
  cnt.className = 'badge badge-phase';
  cnt.textContent = track.count;
  meta.append(lvl, cnt);
  wrap.appendChild(meta);

  const desc = document.createElement('p');
  desc.textContent = track.description;
  wrap.appendChild(desc);

  const label = document.createElement('div');
  label.className = 'modal-section-label';
  label.textContent = 'Core Syllabus Topics';
  wrap.appendChild(label);

  const ul = document.createElement('ul');
  ul.className = 'bullet-list';
  track.syllabus.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    ul.appendChild(li);
  });
  wrap.appendChild(ul);

  openModal({
    title: track.title,
    bodyEl: wrap,
    footerButtons: [
      { label: 'Close', className: 'btn-secondary' },
      {
        label: 'Explore Preview Problems',
        className: 'btn-primary',
        onClick: () => document.querySelector('#problems')?.scrollIntoView({ behavior: 'smooth' })
      }
    ]
  });
}

export function initModalSystem() {
  const { overlay, closeBtn } = getElements();
  if (!overlay) return;

  closeBtn?.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) {
      closeModal();
    }
  });

  // Delegate triggers for phase preview modals
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-phase-modal]');
    if (!trigger) return;
    openPhaseModal(trigger.getAttribute('data-open-phase-modal'));
  });
}
