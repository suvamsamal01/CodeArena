/**
 * CodeArena — Landing Page Entry Point (`index.html`)
 * Fully JSON-driven using shared core services, reusable UI components,
 * and feature modules so adding problems, languages, or nav items requires
 * zero edits to HTML or this file.
 */

import {
  loadSiteConfig,
  loadLanguages,
  loadProblems,
  loadTracks,
  loadContests,
  loadTiers,
  loadRoadmap,
  loadFaqs
} from './core/data-loader.js';
import { h, icon, clear } from './core/dom.js';
import { subscribe } from './core/store.js';
import { renderNavbar } from './components/navbar.js';
import { renderFooter } from './components/footer.js';
import { initModalSystem, openTrackModal } from './components/modal.js';
import { mountProblemTable } from './components/problem-table.js';
import { initAnimations } from './components/animations.js';
import { mountSandbox } from './modules/arena-preview.js';
import { startContestCountdown, renderContestRows } from './modules/contests.js';
import { mountRoadmapExplorer } from './modules/roadmap.js';
import { renderRatingTiers } from './modules/leaderboard.js';

function renderHeroMetrics(site, counts) {
  const wrap = document.getElementById('hero-metrics');
  if (!wrap || !site?.heroMetrics) return;
  clear(wrap);
  site.heroMetrics.forEach((m) => {
    const val = counts[m.source] ?? 0;
    wrap.appendChild(
      h('div', { className: 'metric-item' }, [
        h('span', { className: 'metric-value', 'data-counter': val, text: String(val) }),
        h('span', { className: 'metric-label', text: m.label })
      ])
    );
  });
}

function renderTechStrip(site) {
  const wrap = document.getElementById('tech-pills');
  if (!wrap || !site?.techStack) return;
  clear(wrap);
  site.techStack.forEach((item) => {
    wrap.appendChild(
      h('span', { className: 'tech-item' }, [icon(item.icon, { size: 17 }), item.label])
    );
  });
}

function renderTracks(tracks) {
  const grid = document.getElementById('tracks-grid');
  if (!grid) return;
  clear(grid);
  tracks.forEach((track, idx) => {
    grid.appendChild(
      h('article', { className: `glass-card track-card reveal reveal-delay-${Math.min(idx + 1, 3)}` }, [
        h('div', { className: 'track-meta' }, [h('span', { text: track.level }), h('span', { text: track.count })]),
        h('h3', { className: 'track-title', text: track.title }),
        h('p', { className: 'track-desc', text: track.description }),
        h('div', { className: 'track-progress-bar', 'aria-hidden': 'true' }, [
          h('div', { className: 'track-progress-fill', style: { width: `${track.progress}%` } })
        ]),
        h('div', { className: 'track-footer' }, [
          h('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            style: { width: '100%' },
            text: 'View Syllabus',
            onClick: () => openTrackModal(track)
          })
        ])
      ])
    );
  });
}

function renderFaqs(faqs) {
  const listEl = document.getElementById('faq-list');
  if (!listEl) return;
  clear(listEl);

  faqs.forEach((item, index) => {
    const content = h('div', { className: 'faq-content', text: item.a });
    const panel = h('div', { className: 'faq-panel', style: index === 0 ? { maxHeight: '260px' } : null }, [content]);
    const trigger = h('button', {
      type: 'button',
      className: 'faq-trigger',
      'aria-expanded': String(index === 0)
    }, [h('span', { text: item.q }), icon('chevron-down', { size: 18 })]);

    const wrap = h('div', { className: `faq-item${index === 0 ? ' open' : ''}` }, [trigger, panel]);
    trigger.addEventListener('click', () => {
      const willOpen = !wrap.classList.contains('open');
      listEl.querySelectorAll('.faq-item').forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-trigger')?.setAttribute('aria-expanded', 'false');
        const op = other.querySelector('.faq-panel');
        if (op) op.style.maxHeight = '0px';
      });
      if (willOpen) {
        wrap.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.style.maxHeight = `${content.scrollHeight + 16}px`;
      }
    });
    listEl.appendChild(wrap);
  });
}

async function bootstrap() {
  initModalSystem();

  const [site, languages, problems, tracks, contests, tiers, roadmap, faqs] = await Promise.all([
    loadSiteConfig(),
    loadLanguages(),
    loadProblems(),
    loadTracks(),
    loadContests(),
    loadTiers(),
    loadRoadmap(),
    loadFaqs(),
    renderNavbar('home'),
    renderFooter()
  ]);

  renderHeroMetrics(site, {
    roadmapCount: roadmap.length,
    problemCount: problems.length,
    trackCount: tracks.length
  });
  renderTechStrip(site);

  let tableApi = null;
  const arenaApi = mountSandbox(document.getElementById('live-arena'), {
    problems,
    languages,
    onSolved: () => tableApi?.refresh()
  });

  tableApi = mountProblemTable(document.getElementById('landing-problems-mount'), problems, {
    showTopicFilter: false,
    showStatusFilter: false,
    showBookmarks: true,
    onLoadSandbox: (slug) => arenaApi?.loadProblem(slug, true)
  });
  subscribe(() => tableApi?.refresh());

  renderTracks(tracks);
  renderContestRows(document.getElementById('contest-list'), contests.slice(0, 3));
  startContestCountdown();
  renderRatingTiers(document.getElementById('tier-list'), tiers);
  mountRoadmapExplorer(document.getElementById('roadmap-steps'), document.getElementById('roadmap-detail'), roadmap);
  renderFaqs(faqs);

  initAnimations();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
