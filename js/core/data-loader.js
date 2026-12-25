/**
 * Cached async JSON data loader.
 * Loads every config and dataset dynamically from `/data/` so new problems,
 * languages, pages, tracks, or contests can be added without editing HTML/JS.
 */

import { DATA_PATHS, resolvePath } from './config.js';

const cache = new Map();

export async function fetchJSON(relativePath) {
  if (cache.has(relativePath)) {
    return cache.get(relativePath);
  }
  const url = resolvePath(relativePath);
  const promise = fetch(url).then((res) => {
    if (!res.ok) {
      throw new Error(`Failed to load ${relativePath} (${res.status})`);
    }
    return res.json();
  });
  cache.set(relativePath, promise);
  return promise;
}

export const loadSiteConfig = () => fetchJSON(DATA_PATHS.site);
export const loadNavigation = () => fetchJSON(DATA_PATHS.navigation);
export const loadLanguages = () => fetchJSON(DATA_PATHS.languages);
export const loadPhaseModals = () => fetchJSON(DATA_PATHS.phaseModals);
export const loadTracks = () => fetchJSON(DATA_PATHS.tracks);
export const loadContests = () => fetchJSON(DATA_PATHS.contests);
export const loadTiers = () => fetchJSON(DATA_PATHS.tiers);
export const loadLeaderboard = () => fetchJSON(DATA_PATHS.leaderboard);
export const loadRoadmap = () => fetchJSON(DATA_PATHS.roadmap);
export const loadFaqs = () => fetchJSON(DATA_PATHS.faqs);
export const loadPlaygroundTemplates = () => fetchJSON(DATA_PATHS.playgroundTemplates);

/**
 * Reads `data/problems/index.json` manifest and loads every listed problem file
 * in parallel, normalizing optional sandbox metadata.
 */
export async function loadProblems() {
  const files = await fetchJSON(DATA_PATHS.problemsIndex);
  const problems = await Promise.all(
    files.map((filename) => fetchJSON(`${DATA_PATHS.problemsDir}${filename}`))
  );
  return problems.map((p) => ({
    ...p,
    sandboxId: p.sandbox ? p.slug : null
  }));
}

export function clearDataCache() {
  cache.clear();
}
