/**
 * Persistent Dark / Light theme manager.
 * Applies `data-theme` on `<html>` and stores the preference in localStorage.
 */

const THEME_KEY = 'codearena_theme';

export function getTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage issues
  }
  return 'dark';
}

export function applyTheme(theme) {
  const safe = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', safe);
  try {
    localStorage.setItem(THEME_KEY, safe);
  } catch {
    // Ignore storage issues
  }
  return safe;
}

export function toggleTheme() {
  return applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
}

export function initTheme() {
  return applyTheme(getTheme());
}
