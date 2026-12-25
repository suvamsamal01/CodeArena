/**
 * Central path resolution & constants.
 * Computes the project root URL dynamically from this module's location so
 * every page (root `index.html` or nested `pages/*.html`) resolves JSON files,
 * assets, and cross-page links accurately without hardcoding relative `../`.
 */

export const PROJECT_ROOT = new URL('../../', import.meta.url);

export function resolvePath(relativePath = '') {
  const clean = String(relativePath).replace(/^\.?\//, '');
  return new URL(clean, PROJECT_ROOT).href;
}

export function resolveLink(href = '') {
  if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) return href;
  return resolvePath(href);
}

export const DATA_PATHS = {
  site: 'data/config/site.json',
  navigation: 'data/config/navigation.json',
  languages: 'data/config/languages.json',
  phaseModals: 'data/config/phase-modals.json',
  problemsIndex: 'data/problems/index.json',
  problemsDir: 'data/problems/',
  tracks: 'data/tracks.json',
  contests: 'data/contests.json',
  tiers: 'data/tiers.json',
  leaderboard: 'data/leaderboard.json',
  roadmap: 'data/roadmap.json',
  faqs: 'data/faqs.json',
  playgroundTemplates: 'data/playground-templates.json'
};
