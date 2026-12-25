/**
 * Reusable 9-Phase Roadmap Explorer module.
 * Powers both the Landing Page section and dedicated `pages/roadmap.html`.
 */

import { loadRoadmap } from '../core/data-loader.js';
import { h, icon, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';

export function mountRoadmapExplorer(stepsEl, detailEl, phases) {
  if (!stepsEl || !detailEl || !Array.isArray(phases) || phases.length === 0) return;

  let activeNum = phases[0].num;

  const renderDetail = () => {
    const phase = phases.find((p) => p.num === activeNum) || phases[0];
    clear(detailEl).append(
      h('div', { className: 'modal-meta-row', style: { marginBottom: '0' } }, [
        h('span', { className: 'badge badge-purple', text: `Phase ${phase.num} of ${phases.length}` }),
        h('span', { className: `badge ${phase.status === 'live' ? 'badge-live' : 'badge-phase'}`, text: phase.statusLabel })
      ]),
      h('h3', { text: phase.title }),
      h('p', { text: phase.summary }),
      h(
        'ul',
        { className: 'roadmap-deliverables' },
        phase.deliverables.map((item) => h('li', {}, [icon('check-circle', { size: 16 }), h('span', { text: item })]))
      )
    );
  };

  clear(stepsEl);
  phases.forEach((phase) => {
    const btn = h('button', {
      type: 'button',
      className: `roadmap-btn${phase.status === 'live' ? ' live' : ''}${phase.num === activeNum ? ' active' : ''}`,
      role: 'tab',
      'aria-selected': String(phase.num === activeNum),
      onClick: () => {
        activeNum = phase.num;
        stepsEl.querySelectorAll('.roadmap-btn').forEach((el, idx) => {
          const sel = phases[idx].num === activeNum;
          el.classList.toggle('active', sel);
          el.setAttribute('aria-selected', String(sel));
        });
        renderDetail();
      }
    }, [
      h('span', { className: 'roadmap-num', text: `PHASE ${String(phase.num).padStart(2, '0')}` }),
      h('span', { className: 'roadmap-name', text: phase.title })
    ]);
    stepsEl.appendChild(btn);
  });

  renderDetail();
}

async function initRoadmapPage() {
  initModalSystem();
  await Promise.all([renderNavbar('roadmap'), renderFooter()]);
  const phases = await loadRoadmap();

  mountRoadmapExplorer(document.getElementById('roadmap-steps'), document.getElementById('roadmap-detail'), phases);

  const listEl = document.getElementById('roadmap-full-list');
  if (listEl) {
    clear(listEl);
    phases.forEach((p) => {
      listEl.appendChild(
        h('article', { className: 'glass-card feature-card reveal' }, [
          h('div', { className: 'feature-card-top' }, [
            h('span', { className: 'badge badge-purple', text: `Phase ${String(p.num).padStart(2, '0')}` }),
            h('span', { className: `badge ${p.status === 'live' ? 'badge-live' : 'badge-phase'}`, text: p.statusLabel })
          ]),
          h('h3', { className: 'feature-title', text: p.title }),
          h('p', { className: 'feature-desc', text: p.summary }),
          h('ul', { className: 'roadmap-deliverables' }, p.deliverables.map((d) => h('li', {}, [icon('check-circle', { size: 15 }), h('span', { text: d })])))
        ])
      );
    });
  }

  initAnimations();
}

if (document.body.dataset.page === 'roadmap') {
  initRoadmapPage();
}
