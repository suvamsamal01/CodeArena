'use strict';

/**
 * Supported execution languages mapped to Judge0 CE language IDs.
 * Credentials are never stored here — only read from `env.judge0`.
 */
const SUPPORTED_LANGUAGES = {
  javascript: { id: 'javascript', label: 'JavaScript (Node.js)', judge0Id: 63, extension: '.js' },
  python: { id: 'python', label: 'Python 3', judge0Id: 71, extension: '.py' },
  c: { id: 'c', label: 'C (GCC 9.2)', judge0Id: 50, extension: '.c' },
  cpp: { id: 'cpp', label: 'C++ (GCC 9.2)', judge0Id: 54, extension: '.cpp' },
  java: { id: 'java', label: 'Java (OpenJDK)', judge0Id: 62, extension: '.java' }
};

function getLanguageSpec(langId) {
  return SUPPORTED_LANGUAGES[String(langId || '').toLowerCase()] || null;
}

module.exports = { SUPPORTED_LANGUAGES, getLanguageSpec };
