/**
 * Practice Module (`pages/practice.html`).
 * Combines the full JSON-driven Problem Catalog with an integrated Live JS
 * Sandbox. Reads `?problem=<slug>` query params to load problems directly.
 */

import { loadProblems, loadLanguages } from '../core/data-loader.js';
import { requireAuth } from '../core/auth.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { mountProblemTable } from '../components/problem-table.js';
import { mountSandbox } from './arena-preview.js';
import { initAnimations } from '../components/animations.js';
import { subscribe } from '../core/store.js';

async function initPractice() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('practice'), renderFooter()]);

  const [problems, languages] = await Promise.all([loadProblems(), loadLanguages()]);
  const params = new URLSearchParams(window.location.search);
  const initialSlug = params.get('problem');

  let tableApi = null;
  const sandboxApi = mountSandbox(document.getElementById('live-arena'), {
    problems,
    languages,
    initialSlug,
    onSolved: () => tableApi?.refresh()
  });

  tableApi = mountProblemTable(document.getElementById('practice-table-mount'), problems, {
    showTopicFilter: true,
    showStatusFilter: true,
    showBookmarks: true,
    onLoadSandbox: (slug) => sandboxApi?.loadProblem(slug, true)
  });

  subscribe(() => tableApi?.refresh());
  initAnimations();
}

initPractice();
