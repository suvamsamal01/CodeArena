/**
 * Dynamic, JSON-driven Navigation Bar & Mobile Slide-Over Drawer.
 * Reads `data/config/navigation.json` & `data/config/site.json` so adding,
 * removing, or reordering links updates every page automatically.
 */

import { loadNavigation, loadSiteConfig } from '../core/data-loader.js';
import { resolveLink, resolvePath } from '../core/config.js';
import { h, icon, clear } from '../core/dom.js';
import { getCurrentUser, isAuthenticated, logout } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { initTheme, getTheme, toggleTheme } from '../core/theme.js';
import { openModal, openPhaseModal } from './modal.js';
import { showToast } from './toast.js';

function createBrand(site, onClick) {
  return h(
    'a',
    { href: resolveLink(site.homePath), className: 'brand', 'aria-label': `${site.siteName}${site.siteAccent} Home`, onClick },
    [
      h('img', { src: resolvePath(site.logoPath), alt: '', className: 'brand-mark', width: 34, height: 34 }),
      h('span', { className: 'brand-text' }, [site.siteName, h('span', { text: site.siteAccent })])
    ]
  );
}

function createActionControl(action, extraClick) {
  const cls = `btn ${action.variant || 'btn-secondary btn-sm'}`;
  const children = [action.label];
  if (action.icon) children.push(icon(action.icon, { size: 16 }));

  if (action.modal) {
    return h('button', {
      type: 'button',
      className: cls,
      onClick: () => {
        extraClick?.();
        openPhaseModal(action.modal);
      }
    }, children);
  }
  return h('a', { href: resolveLink(action.href), className: cls, onClick: extraClick }, children);
}

async function openNotificationCenter(badgeEl) {
  if (!isAuthenticated()) {
    window.location.href = resolveLink('pages/login.html');
    return;
  }

  const wrap = h('div', { className: 'contest-list' }, [
    h('p', { className: 'muted-note', text: 'Loading notifications...' })
  ]);

  const loadList = async () => {
    try {
      const data = await apiFetch('/api/engagement/notifications?limit=20');
      clear(wrap);
      const list = data.notifications || [];
      if (badgeEl) {
        badgeEl.textContent = data.unreadCount > 0 ? String(data.unreadCount) : '';
        badgeEl.hidden = !(data.unreadCount > 0);
      }

      if (list.length === 0) {
        wrap.appendChild(
          h('p', {
            className: 'muted-note',
            text: 'No notifications yet. Solve problems, hit streaks, or claim certificates to earn alerts!'
          })
        );
        return;
      }

      list.forEach((n) => {
        wrap.appendChild(
          h('div', { className: `contest-row${n.read ? '' : ' notif-unread'}` }, [
            h('div', { className: 'contest-info' }, [
              h('strong', { text: n.title }),
              h('span', { text: `${n.message} · ${new Date(n.createdAt).toLocaleDateString()}` })
            ]),
            !n.read
              ? h('button', {
                  type: 'button',
                  className: 'btn btn-ghost btn-sm',
                  text: 'Read',
                  onClick: async () => {
                    await apiFetch(`/api/engagement/notifications/${n._id}/read`, { method: 'PATCH' });
                    loadList();
                  }
                })
              : h('span', { className: 'badge badge-phase', text: 'Read' })
          ])
        );
      });
    } catch (err) {
      clear(wrap).appendChild(
        h('p', { className: 'muted-note', text: `Could not load notifications: ${err.message}` })
      );
    }
  };

  openModal({
    title: 'Notifications Center',
    bodyEl: wrap,
    footerButtons: [
      {
        label: 'Mark All Read',
        className: 'btn-outline-glow',
        close: false,
        onClick: async () => {
          try {
            await apiFetch('/api/engagement/notifications/read-all', { method: 'PATCH' });
            showToast('All notifications marked as read.', 'success');
            loadList();
          } catch (err) {
            showToast(err.message, 'info');
          }
        }
      },
      { label: 'Close', className: 'btn-secondary' }
    ]
  });

  loadList();
}

function createThemeButton() {
  const btn = h('button', {
    type: 'button',
    className: 'icon-action-btn theme-toggle-btn',
    'aria-label': 'Toggle dark and light theme',
    title: 'Toggle Dark / Light Theme',
    text: getTheme() === 'light' ? '🌙' : '☀️'
  });
  btn.addEventListener('click', () => {
    const next = toggleTheme();
    document.querySelectorAll('.theme-toggle-btn').forEach((el) => {
      el.textContent = next === 'light' ? '🌙' : '☀️';
    });
  });
  return btn;
}

function buildAuthActions(navActions, extraClick) {
  const themeBtn = createThemeButton();

  if (isAuthenticated()) {
    const user = getCurrentUser();
    const displayName = user?.name || user?.handle || 'User';
    const initials = displayName
      .split(/\s+/)
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() || '')
      .join('');

    const badgeEl = h('span', { className: 'notif-badge', hidden: true });
    const bellBtn = h(
      'button',
      {
        type: 'button',
        className: 'icon-action-btn notif-bell-btn',
        'aria-label': 'Open notifications',
        title: 'Notifications',
        onClick: () => {
          extraClick?.();
          openNotificationCenter(badgeEl);
        }
      },
      ['🔔', badgeEl]
    );

    // Non-blocking unread count fetch
    apiFetch('/api/engagement/notifications?limit=1')
      .then((d) => {
        if (d.unreadCount > 0) {
          badgeEl.textContent = String(d.unreadCount);
          badgeEl.hidden = false;
        }
      })
      .catch(() => {});

    const avatarEl = user?.photoURL
      ? h('img', {
          src: user.photoURL,
          alt: displayName,
          className: 'nav-user-avatar',
          referrerpolicy: 'no-referrer'
        })
      : h('span', { className: 'nav-user-initials', text: initials || 'CA' });

    const profilePill = h(
      'a',
      { href: resolveLink('pages/profile.html'), className: 'nav-user-pill', onClick: extraClick },
      [avatarEl, h('span', { text: displayName.split(' ')[0] })]
    );

    const adminBtn =
      user?.role === 'admin'
        ? h('a', {
            href: resolveLink('pages/admin.html'),
            className: 'btn btn-outline-glow btn-sm',
            text: 'Admin',
            onClick: extraClick
          })
        : null;

    const logoutBtn = h('button', {
      type: 'button',
      className: 'btn btn-ghost btn-sm',
      text: 'Logout',
      onClick: () => {
        extraClick?.();
        logout();
      }
    });

    return [themeBtn, bellBtn, adminBtn, profilePill, logoutBtn].filter(Boolean);
  }

  return [
    themeBtn,
    h('a', { href: resolveLink('pages/admin.html'), className: 'btn btn-outline-glow btn-sm', text: 'Admin', onClick: extraClick }),
    h('a', { href: resolveLink('pages/login.html'), className: 'btn btn-ghost btn-sm', text: 'Sign In', onClick: extraClick }),
    h('a', { href: resolveLink('pages/signup.html'), className: 'btn btn-primary btn-sm', onClick: extraClick }, [
      'Sign Up',
      icon('arrow-right', { size: 15 })
    ])
  ];
}

export async function renderNavbar(activePageId = document.body.dataset.page || 'home') {
  initTheme();
  const header = document.getElementById('site-header');
  if (!header) return;

  const [site, nav] = await Promise.all([loadSiteConfig(), loadNavigation()]);

  let drawer = document.getElementById('mobile-drawer');
  if (!drawer) {
    drawer = h('div', { className: 'mobile-drawer', id: 'mobile-drawer', 'aria-hidden': 'true' });
    document.body.appendChild(drawer);
  }

  let openBtn;
  const setDrawerOpen = (isOpen) => {
    drawer.classList.toggle('open', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));
    openBtn?.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('no-scroll', isOpen);
    if (isOpen) drawer.querySelector('.drawer-close')?.focus();
    else openBtn?.focus();
  };

  // Build desktop header
  const desktopLinks = nav.primaryNav.map((item) => {
    const isActive = (item.pages || []).includes(activePageId) || item.id === activePageId;
    return h('a', {
      href: resolveLink(item.href),
      className: `nav-link${isActive ? ' active' : ''}`,
      'aria-current': isActive ? 'page' : null,
      text: item.label
    });
  });

  openBtn = h('button', {
    type: 'button',
    className: 'mobile-toggle',
    id: 'mobile-menu-open',
    'aria-label': 'Open navigation menu',
    'aria-controls': 'mobile-drawer',
    'aria-expanded': 'false',
    onClick: () => setDrawerOpen(true)
  }, icon('menu', { size: 20 }));

  clear(header).appendChild(
    h('div', { className: 'container nav-inner' }, [
      createBrand(site),
      h('nav', { className: 'nav-links', 'aria-label': 'Primary navigation' }, desktopLinks),
      h('div', { className: 'nav-actions' }, buildAuthActions(nav.navActions)),
      openBtn
    ])
  );

  // Build mobile drawer
  const closeBtn = h('button', {
    type: 'button',
    className: 'drawer-close',
    id: 'mobile-menu-close',
    'aria-label': 'Close navigation menu',
    onClick: () => setDrawerOpen(false)
  }, icon('close', { size: 18 }));

  const drawerLinks = nav.primaryNav.map((item) => {
    const isActive = (item.pages || []).includes(activePageId) || item.id === activePageId;
    return h('a', {
      href: resolveLink(item.href),
      className: `drawer-link${isActive ? ' active' : ''}`,
      text: item.label,
      onClick: () => setDrawerOpen(false)
    });
  });

  const panel = h('div', { className: 'mobile-drawer-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Mobile navigation' }, [
    h('div', { className: 'drawer-header' }, [createBrand(site, () => setDrawerOpen(false)), closeBtn]),
    h('nav', { className: 'drawer-links', 'aria-label': 'Mobile links' }, drawerLinks),
    h('div', { className: 'drawer-actions' }, buildAuthActions(nav.navActions, () => setDrawerOpen(false)))
  ]);

  const backdrop = h('div', {
    className: 'mobile-drawer-backdrop',
    id: 'mobile-drawer-backdrop',
    onClick: () => setDrawerOpen(false)
  });

  clear(drawer).append(backdrop, panel);

  // Scroll glass state
  const updateScrollState = () => header.classList.toggle('scrolled', window.scrollY > 20);
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      setDrawerOpen(false);
    }
  });

  // Delegated smooth scroll helper
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-scroll-to]');
    if (!trigger) return;
    const target = document.querySelector(trigger.getAttribute('data-scroll-to'));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
