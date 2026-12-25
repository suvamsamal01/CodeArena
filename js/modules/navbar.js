/**
 * Scroll-aware navbar, active section highlighting, smooth button scrolling,
 * and accessible mobile slide-over drawer.
 */

export function initNavbar() {
  const header = document.getElementById('site-header');
  const openBtn = document.getElementById('mobile-menu-open');
  const closeBtn = document.getElementById('mobile-menu-close');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('mobile-drawer-backdrop');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const drawerLinks = Array.from(document.querySelectorAll('.drawer-link'));

  const updateScrollState = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 24);
  };
  updateScrollState();
  window.addEventListener('scroll', updateScrollState, { passive: true });

  const setDrawerOpen = (isOpen) => {
    if (!drawer || !openBtn) return;
    drawer.classList.toggle('open', isOpen);
    drawer.setAttribute('aria-hidden', String(!isOpen));
    openBtn.setAttribute('aria-expanded', String(isOpen));
    document.body.classList.toggle('no-scroll', isOpen);
    if (isOpen) {
      closeBtn?.focus();
    } else {
      openBtn.focus();
    }
  };

  openBtn?.addEventListener('click', () => setDrawerOpen(true));
  closeBtn?.addEventListener('click', () => setDrawerOpen(false));
  backdrop?.addEventListener('click', () => setDrawerOpen(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('open')) {
      setDrawerOpen(false);
    }
  });

  drawer?.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => {
      if (drawer.classList.contains('open')) {
        setDrawerOpen(false);
      }
    });
  });

  // Delegated smooth scroll for action buttons
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-scroll-to]');
    if (!trigger) return;
    const target = document.querySelector(trigger.getAttribute('data-scroll-to'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Active section scroll spy
  const sections = ['features', 'problems', 'tracks', 'contests', 'roadmap', 'faq']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length > 0) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          navLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
          drawerLinks.forEach((l) => l.classList.toggle('active', l.getAttribute('href') === id));
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0.01 }
    );
    sections.forEach((sec) => spy.observe(sec));
  }
}
