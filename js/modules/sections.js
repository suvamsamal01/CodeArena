/**
 * Populates and wires up Skill Tracks, Upcoming Contests countdown & reminders,
 * Elo Rating Tiers, Interactive 9-Phase Roadmap, and accessible FAQ Accordion.
 */

import {
  SKILL_TRACKS,
  UPCOMING_CONTESTS,
  RATING_TIERS,
  ROADMAP_PHASES,
  FAQ_ITEMS
} from '../data/landing-data.js';
import { openTrackModal } from './modal.js';
import { showToast } from './toast.js';

const REMINDERS_KEY = 'codearena_contest_reminders';

function loadReminders() {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveReminders(set) {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota issues
  }
}

function getNextSaturdayTarget() {
  const now = new Date();
  const target = new Date(now);
  const daysUntilSat = (6 - now.getDay() + 7) % 7;
  target.setDate(now.getDate() + (daysUntilSat === 0 && now.getHours() >= 20 ? 7 : daysUntilSat));
  target.setHours(20, 0, 0, 0);
  if (target <= now) {
    target.setDate(target.getDate() + 7);
  }
  return target;
}

export function initTracksSection() {
  const grid = document.getElementById('tracks-grid');
  if (!grid) return;

  SKILL_TRACKS.forEach((track, idx) => {
    const card = document.createElement('article');
    card.className = `glass-card track-card reveal reveal-delay-${Math.min(idx + 1, 3)}`;

    const meta = document.createElement('div');
    meta.className = 'track-meta';
    const lvl = document.createElement('span');
    lvl.textContent = track.level;
    const cnt = document.createElement('span');
    cnt.textContent = track.count;
    meta.append(lvl, cnt);

    const title = document.createElement('h3');
    title.className = 'track-title';
    title.textContent = track.title;

    const desc = document.createElement('p');
    desc.className = 'track-desc';
    desc.textContent = track.description;

    const bar = document.createElement('div');
    bar.className = 'track-progress-bar';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('div');
    fill.className = 'track-progress-fill';
    fill.style.width = `${track.progress}%`;
    bar.appendChild(fill);

    const footer = document.createElement('div');
    footer.className = 'track-footer';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary btn-sm';
    btn.style.width = '100%';
    btn.textContent = 'View Syllabus';
    btn.addEventListener('click', () => openTrackModal(track));
    footer.appendChild(btn);

    card.append(meta, title, desc, bar, footer);
    grid.appendChild(card);
  });
}

export function initContestsAndTiers() {
  const listEl = document.getElementById('contest-list');
  const tierEl = document.getElementById('tier-list');

  if (listEl) {
    const reminders = loadReminders();

    UPCOMING_CONTESTS.forEach((contest) => {
      const row = document.createElement('div');
      row.className = 'contest-row';

      const info = document.createElement('div');
      info.className = 'contest-info';
      const title = document.createElement('strong');
      title.textContent = contest.title;
      const sched = document.createElement('span');
      sched.textContent = contest.schedule;
      info.append(title, sched);

      const btn = document.createElement('button');
      btn.type = 'button';
      const syncBtn = () => {
        const active = reminders.has(contest.id);
        btn.className = active ? 'btn btn-outline-glow btn-sm' : 'btn btn-secondary btn-sm';
        btn.textContent = active ? 'Reminded ✓' : 'Remind Me';
        btn.setAttribute('aria-pressed', String(active));
      };
      syncBtn();

      btn.addEventListener('click', () => {
        if (reminders.has(contest.id)) {
          reminders.delete(contest.id);
          showToast(`Removed local reminder for ${contest.title}.`, 'info');
        } else {
          reminders.add(contest.id);
          showToast(`Reminder saved locally for ${contest.title}.`, 'success');
        }
        saveReminders(reminders);
        syncBtn();
      });

      row.append(info, btn);
      listEl.appendChild(row);
    });
  }

  if (tierEl) {
    RATING_TIERS.forEach((tier) => {
      const row = document.createElement('div');
      row.className = 'tier-row';

      const icon = document.createElement('div');
      icon.className = `tier-badge-icon ${tier.cls}`;
      icon.textContent = tier.code;

      const info = document.createElement('div');
      info.className = 'tier-info';
      const name = document.createElement('strong');
      name.textContent = tier.name;
      const note = document.createElement('span');
      note.textContent = tier.note;
      info.append(name, note);

      const elo = document.createElement('span');
      elo.className = 'tier-elo';
      elo.textContent = tier.range;

      row.append(icon, info, elo);
      tierEl.appendChild(row);
    });
  }

  // Live contest countdown ticking every second
  const dEl = document.getElementById('cd-days');
  const hEl = document.getElementById('cd-hours');
  const mEl = document.getElementById('cd-mins');
  const sEl = document.getElementById('cd-secs');

  if (dEl && hEl && mEl && sEl) {
    const target = getNextSaturdayTarget();
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const diff = Math.max(0, target.getTime() - Date.now());
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      dEl.textContent = pad(days);
      hEl.textContent = pad(hours);
      mEl.textContent = pad(mins);
      sEl.textContent = pad(secs);
    };
    tick();
    setInterval(tick, 1000);
  }
}

export function initRoadmapSection() {
  const stepsEl = document.getElementById('roadmap-steps');
  const detailEl = document.getElementById('roadmap-detail');
  if (!stepsEl || !detailEl) return;

  let activeNum = 1;

  const renderDetail = () => {
    const phase = ROADMAP_PHASES.find((p) => p.num === activeNum) || ROADMAP_PHASES[0];
    detailEl.innerHTML = '';

    const meta = document.createElement('div');
    meta.className = 'modal-meta-row';
    meta.style.marginBottom = '0';
    const numBadge = document.createElement('span');
    numBadge.className = 'badge badge-purple';
    numBadge.textContent = `Phase ${phase.num} of 9`;
    const statusBadge = document.createElement('span');
    statusBadge.className = `badge ${phase.status === 'live' ? 'badge-live' : 'badge-phase'}`;
    statusBadge.textContent = phase.statusLabel;
    meta.append(numBadge, statusBadge);

    const heading = document.createElement('h3');
    heading.textContent = phase.title;

    const summary = document.createElement('p');
    summary.textContent = phase.summary;

    const ul = document.createElement('ul');
    ul.className = 'roadmap-deliverables';
    phase.deliverables.forEach((item) => {
      const li = document.createElement('li');
      li.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="m9 12 2 2 4-4"></path></svg><span></span>`;
      li.querySelector('span').textContent = item;
      ul.appendChild(li);
    });

    detailEl.append(meta, heading, summary, ul);
  };

  ROADMAP_PHASES.forEach((phase) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `roadmap-btn${phase.status === 'live' ? ' live' : ''}${phase.num === activeNum ? ' active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(phase.num === activeNum));

    const numRow = document.createElement('span');
    numRow.className = 'roadmap-num';
    numRow.textContent = `PHASE ${String(phase.num).padStart(2, '0')}`;

    const name = document.createElement('span');
    name.className = 'roadmap-name';
    name.textContent = phase.title;

    btn.append(numRow, name);
    btn.addEventListener('click', () => {
      activeNum = phase.num;
      stepsEl.querySelectorAll('.roadmap-btn').forEach((el, idx) => {
        const selected = idx + 1 === activeNum;
        el.classList.toggle('active', selected);
        el.setAttribute('aria-selected', String(selected));
      });
      renderDetail();
    });

    stepsEl.appendChild(btn);
  });

  renderDetail();
}

export function initFaqAccordion() {
  const listEl = document.getElementById('faq-list');
  if (!listEl) return;

  FAQ_ITEMS.forEach((item, index) => {
    const wrap = document.createElement('div');
    wrap.className = `faq-item${index === 0 ? ' open' : ''}`;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'faq-trigger';
    trigger.setAttribute('aria-expanded', String(index === 0));
    trigger.innerHTML = `<span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    trigger.querySelector('span').textContent = item.q;

    const panel = document.createElement('div');
    panel.className = 'faq-panel';
    const content = document.createElement('div');
    content.className = 'faq-content';
    content.textContent = item.a;
    panel.appendChild(content);

    if (index === 0) {
      panel.style.maxHeight = '260px';
    }

    trigger.addEventListener('click', () => {
      const willOpen = !wrap.classList.contains('open');
      listEl.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
        const otherPanel = other.querySelector('.faq-panel');
        if (otherPanel) otherPanel.style.maxHeight = '0px';
      });

      if (willOpen) {
        wrap.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = `${content.scrollHeight + 16}px`;
      }
    });

    wrap.append(trigger, panel);
    listEl.appendChild(wrap);
  });
}
