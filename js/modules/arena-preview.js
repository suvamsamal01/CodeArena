/**
 * Reusable Interactive Code Sandbox Component.
 * Dynamically populates problem tabs from JSON problems that include a `sandbox`
 * block, populates ALL languages from `data/config/languages.json` (no locking
 * or forced redirect), runs JavaScript assertions natively in the browser, and
 * records Accepted runs in `core/store.js`.
 */

import { runJavaScriptTests } from '../core/runner.js';
import { markSolved } from '../core/store.js';
import { h, clear } from '../core/dom.js';
import { showToast } from '../components/toast.js';

export function mountSandbox(rootEl, { problems = [], languages = [], initialSlug = null, onSolved = null } = {}) {
  if (!rootEl) return null;

  const sandboxProblems = problems.filter((p) => p.sandbox && p.sandbox.fnName && Array.isArray(p.sandbox.testCases));
  if (sandboxProblems.length === 0) return null;

  let activeProblem =
    sandboxProblems.find((p) => p.slug === initialSlug || p.id === initialSlug) || sandboxProblems[0];
  let currentLang = languages.find((l) => l.id === 'javascript') || languages[0];
  const userDrafts = new Map();

  const tabsEl = rootEl.querySelector('#arena-tabs');
  const briefEl = rootEl.querySelector('#arena-brief');
  const langSelect = rootEl.querySelector('#arena-lang');
  const textarea = rootEl.querySelector('#arena-code-input');
  const linesEl = rootEl.querySelector('#arena-lines');
  const runBtn = rootEl.querySelector('#arena-run-btn');
  const resetBtn = rootEl.querySelector('#arena-reset-btn');
  const solutionBtn = rootEl.querySelector('#arena-solution-btn');
  const outputEl = rootEl.querySelector('#arena-output');
  const casesEl = rootEl.querySelector('#arena-cases');
  const runtimeEl = rootEl.querySelector('#arena-runtime');
  const consoleEl = rootEl.querySelector('#arena-console');
  const statusEl = outputEl?.querySelector('.arena-status-pill');

  if (!tabsEl || !textarea || !runBtn || !statusEl) return null;

  const draftKey = (probSlug, langId) => `${probSlug}::${langId}`;

  const getStarterCode = (prob, lang) => {
    if (lang.id === 'javascript') return prob.sandbox.starterCode;
    return lang.starterTemplate || `${lang.commentPrefix || '//'} Solve "${prob.title}" in ${lang.label}\n`;
  };

  // Populate ALL languages freely from languages.json
  if (langSelect && languages.length > 0) {
    clear(langSelect);
    languages.forEach((lang) => {
      langSelect.appendChild(
        h('option', {
          value: lang.id,
          selected: lang.id === currentLang.id,
          text: lang.selectLabel || lang.label
        })
      );
    });
  }

  const syncLineNumbers = () => {
    const count = Math.max(1, textarea.value.split('\n').length);
    const nums = [];
    for (let i = 1; i <= count; i++) nums.push(i);
    linesEl.textContent = nums.join('\n');
    linesEl.scrollTop = textarea.scrollTop;
  };

  const renderTabs = () => {
    clear(tabsEl);
    sandboxProblems.forEach((prob) => {
      const btn = h('button', {
        type: 'button',
        className: `arena-tab${prob.slug === activeProblem.slug ? ' active' : ''}`,
        role: 'tab',
        'aria-selected': String(prob.slug === activeProblem.slug),
        text: prob.shortTitle || prob.title,
        onClick: () => loadProblem(prob.slug, false)
      });
      tabsEl.appendChild(btn);
    });
  };

  const renderBrief = () => {
    clear(briefEl).append(
      h('span', { className: 'badge badge-phase', text: activeProblem.id }),
      h('strong', { text: activeProblem.title }),
      h('span', { className: `badge badge-${activeProblem.difficulty.toLowerCase()}`, text: activeProblem.difficulty })
    );
  };

  const setIdleOutput = () => {
    statusEl.className = 'arena-status-pill';
    statusEl.textContent =
      currentLang.runner === 'browser-js'
        ? 'Ready — click Run Tests to execute real assertions'
        : `${currentLang.label} editor active — write your solution freely`;
    runtimeEl.textContent = currentLang.runner === 'browser-js' ? '0 ms' : currentLang.extension;
    clear(casesEl);
    consoleEl.hidden = true;
    consoleEl.textContent = '';
  };

  const loadProblem = (slugOrId, scrollIntoView = true) => {
    const found = sandboxProblems.find((p) => p.slug === slugOrId || p.id === slugOrId);
    if (!found) return;
    userDrafts.set(draftKey(activeProblem.slug, currentLang.id), textarea.value);
    activeProblem = found;
    textarea.value =
      userDrafts.get(draftKey(found.slug, currentLang.id)) ?? getStarterCode(found, currentLang);
    renderTabs();
    renderBrief();
    syncLineNumbers();
    setIdleOutput();

    if (scrollIntoView) {
      rootEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      showToast(`Loaded "${found.title}" (${currentLang.label}).`, 'info');
    }
  };

  const runTests = () => {
    const code = textarea.value;
    userDrafts.set(draftKey(activeProblem.slug, currentLang.id), code);

    if (currentLang.runner !== 'browser-js') {
      clear(casesEl);
      statusEl.className = 'arena-status-pill';
      statusEl.textContent = `${currentLang.label} · Server compiler required to grade tests`;
      runtimeEl.textContent = '—';
      consoleEl.hidden = false;
      consoleEl.textContent = `You can freely write and keep your ${currentLang.label} draft here.\nTo run automated test grading for ${currentLang.label} (Judge0 ID ${currentLang.judge0Id || 'custom'}), connect a Judge0 API endpoint — or switch to JavaScript for instant in-browser test execution.`;
      return;
    }

    const report = runJavaScriptTests(code, activeProblem.sandbox);

    clear(casesEl);
    consoleEl.hidden = true;
    consoleEl.textContent = '';
    runtimeEl.textContent = `${report.elapsedMs.toFixed(2)} ms`;

    if (report.compileError) {
      statusEl.className = 'arena-status-pill fail';
      statusEl.textContent = 'Syntax / Compile Error';
      consoleEl.hidden = false;
      consoleEl.textContent = report.compileError;
      return;
    }

    report.results.forEach((r) => {
      casesEl.appendChild(
        h('div', { className: `case-chip ${r.ok ? 'pass' : 'fail'}` }, [
          h('div', { className: 'case-chip-top' }, [
            h('span', { text: r.label }),
            h('span', { text: r.ok ? 'PASS' : 'FAIL' })
          ]),
          h('div', { className: 'case-detail', title: r.detail, text: r.detail })
        ])
      );
    });

    if (report.allPassed) {
      statusEl.className = 'arena-status-pill pass';
      statusEl.textContent = `Accepted · ${report.passed}/${report.total} tests passed`;
      markSolved(activeProblem.id, {
        title: activeProblem.title,
        runtimeMs: report.elapsedMs,
        language: 'javascript'
      });
      onSolved?.(activeProblem, report);
      showToast(`Accepted: ${activeProblem.title} saved to your local progress.`, 'success');
    } else {
      statusEl.className = 'arena-status-pill fail';
      statusEl.textContent = `${report.passed}/${report.total} tests passed — review failing cases`;
    }

    if (report.logs.length > 0) {
      consoleEl.hidden = false;
      consoleEl.textContent = report.logs.join('\n');
    }
  };

  // Allow switching to ANY language freely — NO reset, NO modal blocker
  langSelect?.addEventListener('change', () => {
    const selectedLang = languages.find((l) => l.id === langSelect.value);
    if (!selectedLang) return;
    userDrafts.set(draftKey(activeProblem.slug, currentLang.id), textarea.value);
    currentLang = selectedLang;
    textarea.value =
      userDrafts.get(draftKey(activeProblem.slug, currentLang.id)) ?? getStarterCode(activeProblem, currentLang);
    syncLineNumbers();
    setIdleOutput();
    showToast(`Switched editor to ${currentLang.label}.`, 'info');
  });

  textarea.addEventListener('input', syncLineNumbers);
  textarea.addEventListener('scroll', () => {
    linesEl.scrollTop = textarea.scrollTop;
  });

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const { selectionStart, selectionEnd, value } = textarea;
      textarea.value = `${value.slice(0, selectionStart)}  ${value.slice(selectionEnd)}`;
      textarea.selectionStart = textarea.selectionEnd = selectionStart + 2;
      syncLineNumbers();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runTests();
    }
  });

  runBtn.addEventListener('click', runTests);

  resetBtn?.addEventListener('click', () => {
    textarea.value = getStarterCode(activeProblem, currentLang);
    userDrafts.set(draftKey(activeProblem.slug, currentLang.id), textarea.value);
    syncLineNumbers();
    setIdleOutput();
    showToast(`Reset starter code for ${activeProblem.title} (${currentLang.label}).`, 'info');
  });

  solutionBtn?.addEventListener('click', () => {
    if (currentLang.id !== 'javascript') {
      showToast(`Reference solution is stored in JavaScript — switch to JavaScript to view it.`, 'info');
      return;
    }
    textarea.value = activeProblem.sandbox.solutionCode;
    userDrafts.set(draftKey(activeProblem.slug, currentLang.id), textarea.value);
    syncLineNumbers();
    showToast(`Loaded JS reference solution for ${activeProblem.title}.`, 'info');
  });

  textarea.value = getStarterCode(activeProblem, currentLang);
  renderTabs();
  renderBrief();
  syncLineNumbers();

  return { loadProblem, runTests };
}
