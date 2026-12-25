/**
 * Mock Coding Interview & Developer Workbench (`pages/interview.html`).
 * Integrates:
 *  - Monaco Editor (syntax highlighting, IntelliSense, formatting)
 *  - Timed Mock Interviews persisted in MongoDB (`/api/interviews/*`)
 *  - AI Code Review & Debug Assistance via Groq (`/api/ai/review`, `/api/ai/debug`)
 *  - Real GitHub OAuth repository access (`/api/github/*`)
 */

import { requireAuth } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { createMonacoEditor } from '../components/monaco-editor.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

const DEFAULT_CODE = {
  javascript: `// Write your solution in Monaco Editor\nfunction solve(input) {\n  // TODO: implement algorithm\n  return input;\n}\n\nconsole.log(solve([2, 7, 11, 15]));\n`,
  python: `# Write your solution in Monaco Editor\ndef solve(nums):\n    # TODO: implement algorithm\n    return nums\n\nprint(solve([2, 7, 11, 15]))\n`,
  cpp: `// Write your solution in Monaco Editor\n#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Ready for interview!" << endl;\n    return 0;\n}\n`,
  java: `// Write your solution in Monaco Editor\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Ready for interview!");\n    }\n}\n`,
  c: `// Write your solution in Monaco Editor\n#include <stdio.h>\n\nint main(void) {\n    printf("Ready for interview!\\n");\n    return 0;\n}\n`
};

function formatClock(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

async function initInterviewPage() {
  if (!requireAuth()) return;
  initModalSystem();
  await Promise.all([renderNavbar('interview'), renderFooter()]);

  const langSelect = document.getElementById('iv-language');
  const diffSelect = document.getElementById('iv-difficulty');
  const durSelect = document.getElementById('iv-duration');
  const startBtn = document.getElementById('iv-start-btn');
  const formatBtn = document.getElementById('iv-format-btn');
  const reviewBtn = document.getElementById('iv-review-btn');
  const debugBtn = document.getElementById('iv-debug-btn');
  const submitBtn = document.getElementById('iv-submit-btn');
  const timerDisplay = document.getElementById('iv-timer-display');
  const titleEl = document.getElementById('iv-problem-title');
  const metaEl = document.getElementById('iv-problem-meta');
  const bodyEl = document.getElementById('iv-problem-body');
  const scoreBadge = document.getElementById('iv-score-badge');
  const reviewOut = document.getElementById('iv-review-output');
  const editorStatus = document.getElementById('iv-editor-status');
  const historyList = document.getElementById('iv-history-list');

  const ghStatusText = document.getElementById('gh-status-text');
  const ghConnectBtn = document.getElementById('gh-connect-btn');
  const ghDisconnectBtn = document.getElementById('gh-disconnect-btn');
  const ghReposList = document.getElementById('gh-repos-list');

  let activeInterview = null;
  let timerHandle = null;
  let editorApi = null;

  try {
    editorApi = await createMonacoEditor(document.getElementById('monaco-container'), {
      value: DEFAULT_CODE[langSelect.value] || DEFAULT_CODE.javascript,
      language: langSelect.value
    });
  } catch (err) {
    if (editorStatus) editorStatus.textContent = `Monaco unavailable: ${err.message}`;
    showToast(err.message, 'info', 4500);
  }

  const startCountdown = (durationMinutes) => {
    if (timerHandle) clearInterval(timerHandle);
    let remaining = durationMinutes * 60;
    timerDisplay.textContent = formatClock(remaining);
    timerHandle = setInterval(() => {
      remaining -= 1;
      timerDisplay.textContent = formatClock(remaining);
      if (remaining <= 0) {
        clearInterval(timerHandle);
        timerHandle = null;
        showToast('Time is up! Submit your solution for scoring.', 'info', 4500);
      }
    }, 1000);
  };

  const renderReviewText = (text) => {
    clear(reviewOut).appendChild(h('pre', { className: 'ai-prose', text }));
  };

  const loadHistory = async () => {
    try {
      const res = await apiFetch('/api/interviews/me');
      const items = res.interviews || [];
      clear(historyList);
      if (items.length === 0) {
        historyList.appendChild(h('p', { className: 'muted-note', text: 'No mock interviews completed yet.' }));
        return;
      }
      items.slice(0, 6).forEach((iv) => {
        historyList.appendChild(
          h('div', { className: 'contest-row' }, [
            h('div', { className: 'contest-info' }, [
              h('strong', { text: iv.problem?.title || 'Mock Interview' }),
              h('span', { text: `${iv.difficulty} · ${iv.language} · ${new Date(iv.createdAt).toLocaleDateString()}` })
            ]),
            h('span', {
              className: `badge ${iv.autoScore !== null ? 'badge-live' : 'badge-phase'}`,
              text: iv.autoScore !== null ? `${iv.autoScore}/100` : iv.status
            })
          ])
        );
      });
    } catch {
      clear(historyList).appendChild(h('p', { className: 'muted-note', text: 'Connect MongoDB backend to load history.' }));
    }
  };

  const loadGitHub = async () => {
    try {
      const status = await apiFetch('/api/github/status');
      if (status.connected && status.github) {
        ghStatusText.textContent = `Connected as @${status.github.username}`;
        ghConnectBtn.hidden = true;
        ghDisconnectBtn.hidden = false;

        const reposRes = await apiFetch('/api/github/repos');
        const repos = reposRes.repos || [];
        clear(ghReposList);
        if (repos.length === 0) {
          ghReposList.appendChild(h('p', { className: 'muted-note', text: 'No repositories found on your GitHub account.' }));
          return;
        }
        repos.slice(0, 8).forEach((r) => {
          ghReposList.appendChild(
            h('div', { className: 'contest-row' }, [
              h('div', { className: 'contest-info' }, [
                h('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer', style: { fontWeight: 600, color: 'var(--accent-fuchsia)' }, text: r.fullName }),
                h('span', { text: `${r.language} · ★ ${r.stars}${r.isPrivate ? ' · Private' : ''}` })
              ]),
              h('span', { className: 'badge badge-phase', text: r.isPrivate ? 'Private' : 'Public' })
            ])
          );
        });
      } else {
        ghStatusText.textContent = status.configured
          ? 'Connect your GitHub account via OAuth.'
          : 'Set GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET in server/.env to enable GitHub OAuth.';
        ghConnectBtn.hidden = false;
        ghDisconnectBtn.hidden = true;
      }
    } catch {
      ghStatusText.textContent = 'Start the Node.js backend to check GitHub OAuth status.';
    }
  };

  langSelect.addEventListener('change', () => {
    const lang = langSelect.value;
    editorApi?.setLanguage(lang);
    if (!activeInterview) {
      editorApi?.setValue(DEFAULT_CODE[lang] || DEFAULT_CODE.javascript);
    }
  });

  formatBtn.addEventListener('click', async () => {
    await editorApi?.format();
    showToast('Code formatted.', 'success');
  });

  const runAiAction = async (mode) => {
    const code = editorApi?.getValue() || '';
    if (!code.trim()) {
      showToast('Write some code in Monaco first.', 'info');
      return;
    }
    const lang = langSelect.value === 'c' ? 'cpp' : langSelect.value;
    renderReviewText(`Running Groq AI ${mode}...`);
    try {
      const res = await apiFetch(`/api/ai/${mode}`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          language: lang,
          code,
          problemContext: activeInterview?.problem
            ? `${activeInterview.problem.title}: ${activeInterview.problem.description}`
            : ''
        })
      });
      renderReviewText(res.reply);
    } catch (err) {
      renderReviewText(`Error: ${err.message}`);
    }
  };

  reviewBtn.addEventListener('click', () => runAiAction('review'));
  debugBtn.addEventListener('click', () => runAiAction('debug'));

  startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    try {
      const res = await apiFetch('/api/interviews/start', {
        method: 'POST',
        body: JSON.stringify({
          difficulty: diffSelect.value,
          language: langSelect.value,
          durationMinutes: Number(durSelect.value) || 30
        })
      });
      activeInterview = res.interview;
      const p = activeInterview.problem;
      titleEl.textContent = `${p.code} · ${p.title}`;
      metaEl.textContent = `${p.difficulty} · ${activeInterview.durationMinutes} min · Target: ${p.targetTime}`;
      scoreBadge.textContent = 'In Progress';
      submitBtn.disabled = false;

      clear(bodyEl).append(
        h('p', { style: { color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '0.75rem' }, text: p.description }),
        ...(p.examples || []).map((ex) => h('pre', { className: 'example-box', text: ex }))
      );

      const starter = p.starterCode?.[langSelect.value] || DEFAULT_CODE[langSelect.value] || '';
      editorApi?.setValue(starter);
      startCountdown(activeInterview.durationMinutes);
      showToast(`Mock interview started: ${p.title}`, 'success');
    } catch (err) {
      showToast(err.message, 'info', 4500);
    } finally {
      startBtn.disabled = false;
    }
  });

  submitBtn.addEventListener('click', async () => {
    if (!activeInterview) return;
    submitBtn.disabled = true;
    renderReviewText('Evaluating your submission with Groq AI Code Review...');
    try {
      const res = await apiFetch(`/api/interviews/${activeInterview._id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          code: editorApi?.getValue() || '',
          language: langSelect.value
        })
      });
      if (timerHandle) {
        clearInterval(timerHandle);
        timerHandle = null;
      }
      const iv = res.interview;
      scoreBadge.className = 'badge badge-live';
      scoreBadge.textContent = `Score: ${iv.autoScore}/100`;
      renderReviewText(iv.reviewFeedback || 'Submitted.');
      showToast(`Interview scored: ${iv.autoScore}/100`, 'success');
      activeInterview = null;
      loadHistory();
    } catch (err) {
      submitBtn.disabled = false;
      renderReviewText(`Error: ${err.message}`);
      showToast(err.message, 'info');
    }
  });

  ghConnectBtn.addEventListener('click', async () => {
    try {
      const res = await apiFetch('/api/github/connect');
      window.location.href = res.url;
    } catch (err) {
      showToast(err.message, 'info', 4500);
    }
  });

  ghDisconnectBtn.addEventListener('click', async () => {
    try {
      await apiFetch('/api/github/disconnect', { method: 'POST' });
      clear(ghReposList).appendChild(h('p', { className: 'muted-note', text: 'GitHub disconnected.' }));
      loadGitHub();
      showToast('GitHub disconnected.', 'info');
    } catch (err) {
      showToast(err.message, 'info');
    }
  });

  const ghResult = new URLSearchParams(window.location.search).get('github');
  if (ghResult === 'connected') showToast('GitHub account connected!', 'success');
  if (ghResult === 'error') showToast('GitHub OAuth failed. Check callback URL and credentials.', 'info', 4500);

  await Promise.all([loadHistory(), loadGitHub()]);
  initAnimations();
}

initInterviewPage();
