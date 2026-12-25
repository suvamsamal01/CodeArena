'use strict';

/**
 * Groq API Service (ONLY supported AI provider in CodeArena).
 * - Never exposes GROQ_API_KEY to the frontend.
 * - Does NOT integrate OpenAI, Gemini, xAI Grok, Anthropic, or any other provider.
 * - Uses specialized system prompts for chat, explain, debug, hint, and optimize.
 */

const { env, getConfigStatus } = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');

const SUPPORTED_AI_LANGUAGES = ['python', 'java', 'cpp', 'javascript'];
const SUPPORTED_MODES = ['chat', 'explain', 'debug', 'hint', 'optimize', 'review'];

const LANGUAGE_LABELS = {
  python: 'Python 3',
  java: 'Java',
  cpp: 'C++',
  javascript: 'JavaScript'
};

const MODE_SYSTEM_PROMPTS = {
  chat: [
    'You are CodeArena AI, powered exclusively by Groq.',
    'You help students learn Data Structures, Algorithms, competitive programming, and software engineering clearly and concisely.',
    'Prefer clean explanations with small illustrative examples when helpful.'
  ].join(' '),

  explain: [
    'You are CodeArena AI (Groq), acting as a patient senior engineer.',
    'Explain the provided code clearly: (1) high-level goal, (2) step-by-step walkthrough of the logic and data structures, (3) edge cases, and (4) brief time & space complexity.',
    'Keep formatting crisp with short sections and bullet points.'
  ].join(' '),

  debug: [
    'You are CodeArena AI (Groq), acting as a sharp debugging mentor.',
    'Identify the exact bug(s), logical flaw(s), or edge-case failures in the provided code.',
    'Explain WHY the issue happens, show a small failing input trace, and provide a minimal targeted fix with explanation.'
  ].join(' '),

  hint: [
    'You are CodeArena AI (Groq), acting as a Socratic DSA coach.',
    'IMPORTANT RULE: Do NOT reveal the complete working solution or paste full solution code.',
    'Instead, give progressive, conceptual hints: (1) key observation or pattern, (2) data structure or technique to consider, (3) a guiding question for the student to think through next, and (4) one subtle edge case to watch for.',
    'Never output a full solved function.'
  ].join(' '),

  optimize: [
    'You are CodeArena AI (Groq), acting as a performance & algorithms reviewer.',
    'Analyze the provided code for: (1) current Time Complexity (Big-O) and Space Complexity (Big-O), (2) bottlenecks or redundant work, (3) concrete optimization approach with improved Big-O complexity, and (4) clean optimized code in the same language.'
  ].join(' '),

  review: [
    'You are CodeArena AI (Groq), acting as a senior code reviewer conducting a technical interview.',
    'Evaluate the submitted code thoroughly and end with an explicit line exactly in the format: SCORE: <integer 0-100>/100.',
    'Cover: (1) Correctness & Edge Cases, (2) Time & Space Complexity (Big-O), (3) Code Readability & Maintainability, (4) Security / Robustness, and (5) Actionable Improvements.'
  ].join(' ')
};

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-12)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 6000)
    }));
}

function buildUserContent({ mode, language, code, message, problemContext, errorOutput }) {
  const parts = [];
  const langLabel = LANGUAGE_LABELS[language] || 'JavaScript';

  if (problemContext) {
    parts.push(`Problem Context:\n${problemContext.trim()}`);
  }
  parts.push(`Language: ${langLabel}`);

  if (code && code.trim()) {
    parts.push(`Code:\n\`\`\`${language}\n${code.trim()}\n\`\`\``);
  }
  if (errorOutput && errorOutput.trim()) {
    parts.push(`Observed Error / Failing Output:\n\`\`\`\n${errorOutput.trim()}\n\`\`\``);
  }
  if (message && message.trim()) {
    parts.push(`User Request:\n${message.trim()}`);
  } else {
    const defaults = {
      explain: 'Please explain this code step by step.',
      debug: 'Please find the bugs in this code and help me fix them.',
      hint: 'Please give me DSA hints for this problem WITHOUT revealing the full solution.',
      optimize: 'Please analyze the time/space complexity and suggest an optimized version.',
      chat: 'Please help me with this coding question.'
    };
    parts.push(`User Request:\n${defaults[mode] || defaults.chat}`);
  }

  return parts.join('\n\n');
}

async function callGroqAPI({ mode = 'chat', language = 'javascript', code = '', message = '', problemContext = '', errorOutput = '', history = [] }) {
  const { groqConfigured } = getConfigStatus();
  if (!groqConfigured) {
    throw new ApiError(
      503,
      'Groq API is not configured. Set GROQ_API_KEY in server/.env (get a key at https://console.groq.com/keys).'
    );
  }

  const safeMode = SUPPORTED_MODES.includes(mode) ? mode : 'chat';
  const safeLang = SUPPORTED_AI_LANGUAGES.includes(language) ? language : 'javascript';

  const systemPrompt = MODE_SYSTEM_PROMPTS[safeMode];
  const userContent = buildUserContent({
    mode: safeMode,
    language: safeLang,
    code,
    message,
    problemContext,
    errorOutput
  });

  const messages = [
    { role: 'system', content: systemPrompt },
    ...sanitizeHistory(history),
    { role: 'user', content: userContent }
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.groq.timeoutMs);

  let response;
  try {
    response = await fetch(`${env.groq.apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.groq.apiKey}`
      },
      body: JSON.stringify({
        model: env.groq.model,
        messages,
        temperature: safeMode === 'hint' ? 0.5 : safeMode === 'debug' ? 0.2 : 0.35,
        max_tokens: safeMode === 'hint' ? 600 : 1200
      }),
      signal: controller.signal
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError(504, 'Groq API request timed out. Please try again.');
    }
    throw new ApiError(502, `Could not reach Groq API: ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new ApiError(
      response.status === 401 ? 502 : response.status,
      response.status === 401
        ? 'Groq authentication failed. Verify GROQ_API_KEY in server/.env.'
        : `Groq API error (${response.status}).`,
      errText.slice(0, 400)
    );
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) {
    throw new ApiError(502, 'Groq returned an empty response.');
  }

  return {
    provider: 'Groq',
    model: data.model || env.groq.model,
    mode: safeMode,
    language: safeLang,
    reply,
    usage: data.usage || null
  };
}

module.exports = {
  SUPPORTED_AI_LANGUAGES,
  SUPPORTED_MODES,
  callGroqAPI
};
