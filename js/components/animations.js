/**
 * Reusable scroll reveal observer, animated numeric counters, and subtle
 * glass card radial spotlight tracking.
 */

let spotlightBound = false;

export function initAnimations() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveals = document.querySelectorAll('.reveal:not(.is-visible)');

  if (prefersReduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => revealObs.observe(el));
  }

  if (!spotlightBound) {
    spotlightBound = true;
    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target.closest('.glass-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      },
      { passive: true }
    );
  }

  const counters = document.querySelectorAll('[data-counter]:not([data-counted])');
  counters.forEach((el) => {
    const target = Number(el.getAttribute('data-counter')) || 0;
    const suffix = el.getAttribute('data-suffix') || '';
    el.setAttribute('data-counted', 'true');

    if (prefersReduced) {
      el.textContent = `${target}${suffix}`;
      return;
    }

    const duration = 800;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(eased * target)}${suffix}`;
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
