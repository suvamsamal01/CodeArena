/**
 * CodeArena AI Assistant Module (`pages/ai-assistant.html`).
 * Talks exclusively to the Node.js backend `/api/ai/*` endpoints (Groq API).
 * ZERO API keys are ever stored or read in frontend JavaScript.
 */

import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

const MODE_LABELS = {
  chat: 'Chat — Ask any DSA, algorithm, or language question.',
  explain: 'Explain — Step-by-step code walkthrough & complexity.',
  debug: 'Debug — Find bugs, failing cases, and minimal fixes.',
  hint: 'DSA Hint — Progressive hints without spoiling the full solution.',
  optimize: 'Optimize — Time/space Big-O analysis & faster approach.'
};

function resolveDefaultApiBase() {
  // If served via Express on port 5000, `/api/ai` works same-origin.
  // If opened from static dev server (e.g. 4173), point to default backend 5000.
  const { protocol, hostname, port } = window.location;
  if (port === '4173' || port === '4174' || port === '5500' || protocol === 'file:') {
    return `http://${hostname || '127.0.0.1'}:5000/api/ai`;
  }
  return '/api/ai';
}

function renderMarkdownLite(text) {
  // XSS-safe lightweight renderer supporting fenced code blocks and plain paragraphs
  const container = h('div', { className: 'ai-reply-body' });
  const parts = String(text || '').split(/```([a-zA-Z0-9+#-]*)\n([\s\S]*?)```/g);
  for (let i = 0; i < parts.length; i += 3) {
    const prose = parts[i];
    if (prose && prose.trim()) {
      container.appendChild(h('p', { className: 'ai-prose', text: prose.trim() }));
    }
    const lang = parts[i + 1];
    const code = parts[i + 2];
    if (code !== undefined) {
      container.appendChild(
        h('div', { className: 'ai-code-block' }, [
          lang ? h('span', { className: 'ai-code-lang mono', text: lang }) : null,
          h('pre', {}, [h('code', { className: 'mono', text: code.trim() })])
        ])
      );
    }
  }
  return container;
}

async function initAiAssistant() {
  initModalSystem();
  await Promise.all([renderNavbar('ai-assistant'), renderFooter()]);

  const statusBadge = document.getElementById('ai-status-badge');
  const apiBaseInput = document.getElementById('ai-api-base');
  const langSelect = document.getElementById('ai-language');
  const problemInput = document.getElementById('ai-problem-context');
  const codeInput = document.getElementById('ai-code-input');
  const errorInput = document.getElementById('ai-error-input');
  const modeTabs = document.getElementById('ai-mode-tabs');
  const modeHint = document.getElementById('ai-mode-hint');
  const messagesEl = document.getElementById('ai-messages');
  const form = document.getElementById('ai-chat-form');
  const promptInput = document.getElementById('ai-prompt-input');
  const sendBtn = document.getElementById('ai-send-btn');
  const clearBtn = document.getElementById('ai-clear-chat');

  if (!messagesEl || !form) return;

  if (apiBaseInput) {
    apiBaseInput.value = resolveDefaultApiBase();
  }

  let currentMode = 'chat';
  let history = [];
  let busy = false;

  const getApiBase = () => (apiBaseInput?.value.trim() || resolveDefaultApiBase()).replace(/\/+$/, '');

  const setMode = (mode) => {
    currentMode = mode;
    modeTabs?.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
    if (modeHint) modeHint.textContent = `${MODE_LABELS[mode] || MODE_LABELS.chat}`;
  };

  const appendMessage = (role, content, meta = '') => {
    const bubble = h('article', { className: `ai-msg ai-msg-${role}` }, [
      h('div', { className: 'ai-msg-head' }, [
        h('strong', { text: role === 'user' ? 'You' : role === 'error' ? 'Backend Notice' : 'CodeArena AI (Groq)' }),
        meta ? h('span', { className: 'mono ai-msg-meta', text: meta }) : null
      ]),
      role === 'assistant' ? renderMarkdownLite(content) : h('p', { className: 'ai-prose', text: content })
    ]);
    messagesEl.appendChild(bubble);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const checkBackendStatus = async () => {
    if (!statusBadge) return;
    try {
      const res = await fetch(`${getApiBase()}/status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.configured) {
        statusBadge.className = 'badge badge-live';
        statusBadge.textContent = `Groq Connected · ${data.model}`;
      } else {
        statusBadge.className = 'badge badge-medium';
        statusBadge.textContent = 'Set GROQ_API_KEY in server/.env';
      }
    } catch {
      statusBadge.className = 'badge badge-phase';
      statusBadge.textContent = 'Backend offline (run server on :5000)';
    }
  };

  const sendRequest = async (modeOverride = null, customPrompt = null) => {
    if (busy) return;
    const activeMode = modeOverride || currentMode;
    const language = langSelect?.value || 'javascript';
    const code = codeInput?.value || '';
    const problemContext = problemInput?.value || '';
    const errorOutput = errorInput?.value || '';
    const message = customPrompt !== null ? customPrompt : (promptInput?.value.trim() || '');

    if (!message && !code.trim() && !problemContext.trim()) {
      showToast('Enter a question, problem statement, or code snippet first.', 'info');
      return;
    }

    const displayPrompt =
      message ||
      `[${activeMode.toUpperCase()}] ${code.trim() ? 'Analyze attached code' : 'Help with attached problem'}`;
    appendMessage('user', displayPrompt, `${activeMode} · ${language}`);
    if (promptInput && customPrompt === null) promptInput.value = '';

    busy = true;
    sendBtn.disabled = true;
    sendBtn.textContent = 'Thinking...';

    try {
      const res = await fetch(`${getApiBase()}/${activeMode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeMode,
          language,
          code,
          problemContext,
          errorOutput,
          message,
          history
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Request failed (${res.status})`);
      }

      history.push({ role: 'user', content: displayPrompt });
      history.push({ role: 'assistant', content: data.reply });
      history = history.slice(-12);

      appendMessage('assistant', data.reply, `${data.model || 'Groq'} · ${data.mode}`);
    } catch (err) {
      appendMessage(
        'error',
        `${err.message}\n\nTo enable live Groq responses: start the backend inside server/ (npm run dev) and set GROQ_API_KEY in server/.env.`
      );
    } finally {
      busy = false;
      sendBtn.disabled = false;
      sendBtn.textContent = 'Send to Groq';
    }
  };

  modeTabs?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    setMode(btn.dataset.mode);
  });

  document.querySelectorAll('[data-ai-quick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-ai-quick');
      setMode(mode);
      sendRequest(mode, '');
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    sendRequest();
  });

  promptInput?.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      sendRequest();
    }
  });

  clearBtn?.addEventListener('click', () => {
    history = [];
    clear(messagesEl);
    appendMessage('assistant', 'Chat cleared. Paste code on the left or ask any Python, Java, C++, or JavaScript question.');
  });

  apiBaseInput?.addEventListener('change', checkBackendStatus);

  setMode('chat');
  appendMessage(
    'assistant',
    'Welcome! I am powered exclusively by **Groq** via the CodeArena Node.js backend.\n\nUse the buttons on the left for **Explain Code**, **Debug Issue**, **DSA Hint** (progressive hints without spoiling full solutions), or **Optimize & Big-O**.'
  );
  checkBackendStatus();
  initAnimations();
}

initAiAssistant();
