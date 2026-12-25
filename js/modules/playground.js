/**
 * Freeform Multi-Language Code Playground Module (`pages/playground.html`).
 * Lets developers select ANY language from `data/config/languages.json`,
 * write and auto-save drafts per language, load starter templates, run
 * JavaScript live in the browser with captured console output, and save
 * reusable snippets locally via `localStorage`.
 */

import { loadLanguages, loadPlaygroundTemplates } from '../core/data-loader.js';
import { requireAuth } from '../core/auth.js';
import { runFreeformJavaScript } from '../core/runner.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

const SNIPPETS_KEY = 'codearena_playground_snippets_v1';
const DRAFT_PREFIX = 'codearena_playground_draft_lang_';
const ACTIVE_LANG_KEY = 'codearena_playground_active_lang';

function readSnippets() {
  try {
    const raw = localStorage.getItem(SNIPPETS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveSnippets(list) {
  try {
    localStorage.setItem(SNIPPETS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues
  }
}

function saveDraft(langId, code) {
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${langId}`, code);
    localStorage.setItem(ACTIVE_LANG_KEY, langId);
  } catch {
    // Ignore storage quota issues
  }
}

function readDraft(langId) {
  try {
    return localStorage.getItem(`${DRAFT_PREFIX}${langId}`);
  } catch {
    return null;
  }
}

function readActiveLang() {
  try {
    return localStorage.getItem(ACTIVE_LANG_KEY);
  } catch {
    return null;
  }
}

async function initPlayground() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('playground'), renderFooter()]);
  const [languages, templates] = await Promise.all([loadLanguages(), loadPlaygroundTemplates()]);

  const langSelect = document.getElementById('pg-lang');
  const templateSelect = document.getElementById('pg-template');
  const textarea = document.getElementById('pg-code-input');
  const linesEl = document.getElementById('pg-lines');
  const runBtn = document.getElementById('pg-run-btn');
  const clearBtn = document.getElementById('pg-clear-btn');
  const saveBtn = document.getElementById('pg-save-btn');
  const copyBtn = document.getElementById('pg-copy-btn');
  const clearOutBtn = document.getElementById('pg-clear-output-btn');
  const statusEl = document.getElementById('pg-status');
  const runtimeEl = document.getElementById('pg-runtime');
  const consoleList = document.getElementById('pg-console-list');
  const snippetNameInput = document.getElementById('pg-snippet-name');
  const savedListEl = document.getElementById('pg-saved-list');

  if (!textarea || !runBtn) return;

  const savedLang = readActiveLang();
  let currentLang = languages.find((l) => l.id === savedLang) || languages[0];

  const syncLineNumbers = () => {
    const count = Math.max(1, textarea.value.split('\n').length);
    const nums = [];
    for (let i = 1; i <= count; i++) nums.push(i);
    linesEl.textContent = nums.join('\n');
    linesEl.scrollTop = textarea.scrollTop;
  };

  const getDefaultCodeForLang = (lang) => {
    if (lang.id === 'javascript' && templates[0]?.code) return templates[0].code;
    return lang.starterTemplate || `${lang.commentPrefix || '//'} Write ${lang.label} code here\n`;
  };

  const loadLanguageCode = (langId, notify = false) => {
    const found = languages.find((l) => l.id === langId);
    if (!found) return;
    // Save current draft before switching
    saveDraft(currentLang.id, textarea.value);

    currentLang = found;
    if (langSelect) langSelect.value = found.id;

    const draft = readDraft(found.id);
    textarea.value = draft !== null && draft.length > 0 ? draft : getDefaultCodeForLang(found);
    saveDraft(found.id, textarea.value);
    syncLineNumbers();

    if (notify) {
      showToast(`Switched editor to ${found.label}.`, 'info');
    }

    if (found.runner !== 'browser-js') {
      statusEl.className = 'arena-status-pill';
      statusEl.textContent = `${found.label} selected`;
      runtimeEl.textContent = 'Ready';
      clear(consoleList).appendChild(
        h('div', {
          className: 'pg-log-line pg-log-info',
          text: `${found.label} (${found.extension}) editor active. You can write, copy, auto-save, and manage snippets freely. In-browser execution runs JavaScript natively; connect a Judge0 API endpoint to execute ${found.label} remotely.`
        })
      );
    } else {
      statusEl.className = 'arena-status-pill';
      statusEl.textContent = 'Ready';
      runtimeEl.textContent = '0 ms';
      clear(consoleList).appendChild(
        h('div', {
          className: 'pg-log-line pg-log-muted',
          text: 'Click "Run Code" (or press Ctrl+Enter) to execute your JavaScript.'
        })
      );
    }
  };

  // Populate ALL languages freely — NO bounce-back, NO lock, NO modal popup
  if (langSelect) {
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

    langSelect.addEventListener('change', () => {
      loadLanguageCode(langSelect.value, true);
    });
  }

  // Populate starter templates from playground-templates.json
  if (templateSelect) {
    clear(templateSelect);
    templates.forEach((t) => {
      templateSelect.appendChild(h('option', { value: t.id, text: `Template: ${t.title}` }));
    });
    templateSelect.addEventListener('change', () => {
      const tpl = templates.find((t) => t.id === templateSelect.value);
      if (!tpl) return;
      if (currentLang.id !== 'javascript') {
        currentLang = languages.find((l) => l.id === 'javascript') || currentLang;
        if (langSelect) langSelect.value = currentLang.id;
      }
      textarea.value = tpl.code;
      saveDraft(currentLang.id, textarea.value);
      syncLineNumbers();
      showToast(`Loaded JS template: ${tpl.title}`, 'info');
    });
  }

  const renderOutput = (report) => {
    runtimeEl.textContent = `${report.elapsedMs.toFixed(2)} ms`;
    clear(consoleList);

    if (report.ok) {
      statusEl.className = 'arena-status-pill pass';
      statusEl.textContent = 'Executed successfully';
    } else {
      statusEl.className = 'arena-status-pill fail';
      statusEl.textContent = 'Error';
    }

    if (report.entries.length === 0 && report.returnValue === undefined && !report.error) {
      consoleList.appendChild(
        h('div', {
          className: 'pg-log-line pg-log-muted',
          text: '(No console output. Use console.log(...) to print values.)'
        })
      );
      return;
    }

    report.entries.forEach((entry) => {
      consoleList.appendChild(
        h('pre', {
          className: `pg-log-line pg-log-${entry.level}`,
          text: entry.level === 'log' ? entry.text : `[${entry.level}] ${entry.text}`
        })
      );
    });

    if (report.returnValue !== undefined) {
      let formatted;
      try {
        formatted = typeof report.returnValue === 'string'
          ? JSON.stringify(report.returnValue)
          : JSON.stringify(report.returnValue, null, 2);
      } catch {
        formatted = String(report.returnValue);
      }
      consoleList.appendChild(
        h('pre', { className: 'pg-log-line pg-log-return', text: `← return ${formatted}` })
      );
    }

    if (report.error) {
      consoleList.appendChild(
        h('pre', { className: 'pg-log-line pg-log-error', text: report.error })
      );
    }
  };

  const runCode = () => {
    saveDraft(currentLang.id, textarea.value);

    if (currentLang.runner !== 'browser-js') {
      statusEl.className = 'arena-status-pill';
      statusEl.textContent = `${currentLang.label} · Server runner needed`;
      runtimeEl.textContent = '—';
      clear(consoleList).append(
        h('div', {
          className: 'pg-log-line pg-log-info',
          text: `Your ${currentLang.label} code is saved locally in your browser.`
        }),
        h('div', {
          className: 'pg-log-line pg-log-muted',
          text: `Direct in-browser execution only supports JavaScript natively. To compile & run ${currentLang.label} (Judge0 language ID ${currentLang.judge0Id || 'custom'}), connect a Judge0 API backend endpoint.`
        })
      );
      return;
    }

    const report = runFreeformJavaScript(textarea.value);
    renderOutput(report);
  };

  const renderSavedSnippets = () => {
    if (!savedListEl) return;
    const snippets = readSnippets();
    clear(savedListEl);

    if (snippets.length === 0) {
      savedListEl.appendChild(
        h('p', {
          className: 'muted-note',
          text: 'No saved snippets yet. Name your code above and click Save Snippet.'
        })
      );
      return;
    }

    snippets.forEach((snip) => {
      const langMeta = languages.find((l) => l.id === snip.language) || { label: snip.language || 'JavaScript' };
      savedListEl.appendChild(
        h('div', { className: 'contest-row' }, [
          h('div', { className: 'contest-info' }, [
            h('strong', { text: snip.name }),
            h('span', { text: `${langMeta.label} · ${snip.code.split('\n').length} lines · Saved ${new Date(snip.savedAt).toLocaleDateString()}` })
          ]),
          h('div', { className: 'row-actions' }, [
            h('button', {
              type: 'button',
              className: 'btn btn-outline-glow btn-sm',
              text: 'Load',
              onClick: () => {
                if (snip.language && languages.some((l) => l.id === snip.language)) {
                  currentLang = languages.find((l) => l.id === snip.language);
                  if (langSelect) langSelect.value = currentLang.id;
                }
                textarea.value = snip.code;
                saveDraft(currentLang.id, textarea.value);
                syncLineNumbers();
                showToast(`Loaded "${snip.name}" (${langMeta.label}).`, 'info');
              }
            }),
            h('button', {
              type: 'button',
              className: 'btn btn-ghost btn-sm',
              text: 'Delete',
              onClick: () => {
                const next = readSnippets().filter((s) => s.id !== snip.id);
                saveSnippets(next);
                renderSavedSnippets();
                showToast(`Deleted "${snip.name}".`, 'info');
              }
            })
          ])
        ])
      );
    });
  };

  textarea.addEventListener('input', () => {
    syncLineNumbers();
    saveDraft(currentLang.id, textarea.value);
  });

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
      saveDraft(currentLang.id, textarea.value);
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCode();
    }
  });

  runBtn.addEventListener('click', runCode);

  clearBtn?.addEventListener('click', () => {
    textarea.value = '';
    saveDraft(currentLang.id, '');
    syncLineNumbers();
    textarea.focus();
  });

  clearOutBtn?.addEventListener('click', () => {
    clear(consoleList);
    statusEl.className = 'arena-status-pill';
    statusEl.textContent = 'Output cleared';
    runtimeEl.textContent = '0 ms';
  });

  copyBtn?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(textarea.value);
      showToast('Code copied to clipboard.', 'success');
    } catch {
      showToast('Clipboard permission blocked by browser.', 'info');
    }
  });

  saveBtn?.addEventListener('click', () => {
    const rawName = snippetNameInput?.value.trim();
    const name = rawName || `Snippet ${readSnippets().length + 1}`;
    const code = textarea.value;
    if (!code.trim()) {
      showToast('Write some code before saving a snippet.', 'info');
      return;
    }
    const next = [
      { id: `${Date.now()}`, name, language: currentLang.id, code, savedAt: new Date().toISOString() },
      ...readSnippets()
    ].slice(0, 20);
    saveSnippets(next);
    if (snippetNameInput) snippetNameInput.value = '';
    renderSavedSnippets();
    showToast(`Saved "${name}" (${currentLang.label}) locally.`, 'success');
  });

  // Load initial draft for active language
  loadLanguageCode(currentLang.id, false);
  renderSavedSnippets();
  initAnimations();
}

initPlayground();
