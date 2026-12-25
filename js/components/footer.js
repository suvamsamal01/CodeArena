/**
 * Dynamic, JSON-driven Footer component.
 * Reads `data/config/site.json` & `data/config/navigation.json`.
 */

import { loadNavigation, loadSiteConfig } from '../core/data-loader.js';
import { resolveLink, resolvePath } from '../core/config.js';
import { h, clear } from '../core/dom.js';
import { openPhaseModal } from './modal.js';

export async function renderFooter() {
  const footer = document.getElementById('site-footer');
  if (!footer) return;

  const [site, nav] = await Promise.all([loadSiteConfig(), loadNavigation()]);

  const brandBlock = h('div', { className: 'footer-brand' }, [
    h('a', { href: resolveLink(site.homePath), className: 'brand' }, [
      h('img', { src: resolvePath(site.logoPath), alt: '', className: 'brand-mark', width: 32, height: 32 }),
      h('span', { className: 'brand-text' }, [site.siteName, h('span', { text: site.siteAccent })])
    ]),
    h('p', { text: site.tagline })
  ]);

  const columns = (nav.footerColumns || []).map((col) =>
    h('div', { className: 'footer-col' }, [
      h('h4', { text: col.title }),
      h(
        'div',
        { className: 'footer-links' },
        col.links.map((link) =>
          link.modal
            ? h('button', { type: 'button', text: link.label, onClick: () => openPhaseModal(link.modal) })
            : h('a', { href: resolveLink(link.href), text: link.label })
        )
      )
    ])
  );

  clear(footer).appendChild(
    h('div', { className: 'container' }, [
      h('div', { className: 'footer-grid' }, [brandBlock, ...columns]),
      h('div', { className: 'footer-bottom' }, [
        h('span', { text: site.copyright }),
        h('span', { className: 'badge badge-live', text: site.phaseBadge })
      ])
    ])
  );
}
