'use strict';

/**
 * Secure Judge0 Code Execution Service.
 * - Never executes submitted code via `child_process` or `eval`.
 * - Keeps credentials strictly in server environment variables.
 * - Enforces CPU time and memory limits per submission.
 * - Normalizes Judge0 status codes into clear verdicts.
 */

const { env } = require('../config/env');
const { getLanguageSpec } = require('../config/judge0');
const { ApiError } = require('../middleware/errorHandler');

function normalizeOutput(str) {
  return String(str ?? '')
    .replace(/\r\n/g, '\n')
    .trim();
}

function mapJudge0StatusToVerdict(statusId, statusDesc) {
  if (statusId === 3) return 'Accepted';
  if (statusId === 4) return 'Wrong Answer';
  if (statusId === 5) return 'Time Limit Exceeded';
  if (statusId === 6) return 'Compilation Error';
  if (statusId >= 7 && statusId <= 12) return 'Runtime Error';
  if (statusDesc && statusDesc.toLowerCase().includes('memory')) return 'Memory Limit Exceeded';
  return 'Internal Error';
}

function buildHeaders() {
  return { 'Content-Type': 'application/json' };
}

async function executeSingle({ code, language, stdin = '', expectedOutput = null, timeLimitSec, memoryLimitKb }) {
  if (!env.judge0.apiUrl) {
    throw new ApiError(
      503,
      'Judge0 execution service is not configured. Set JUDGE0_API_URL=http://127.0.0.1:2358 in server/.env.'
    );
  }

  const langSpec = getLanguageSpec(language);
  if (!langSpec) {
    throw new ApiError(400, `Unsupported execution language: ${language}`);
  }

  const payload = {
    source_code: code,
    language_id: langSpec.judge0Id,
    stdin: String(stdin ?? ''),
    cpu_time_limit: Math.min(Math.max(timeLimitSec || env.judge0.cpuTimeLimit, 0.5), 10),
    memory_limit: Math.min(Math.max(memoryLimitKb || env.judge0.memoryLimitKb, 16000), 512000)
  };

  if (expectedOutput !== null && expectedOutput !== undefined) {
    payload.expected_output = String(expectedOutput);
  }

  const url = `${env.judge0.apiUrl}/submissions?base64_encoded=false&wait=true`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), env.judge0.timeoutMs || 15000);

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiError(
        504,
        `Local Judge0 server at ${env.judge0.apiUrl} timed out while executing code.`
      );
    }
    throw new ApiError(
      503,
      `Local Judge0 server is unavailable at ${env.judge0.apiUrl}. Start your self-hosted Judge0 instance and try again.`
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new ApiError(502, `Judge0 request failed (${response.status})`, errText.slice(0, 400));
  }

  const data = await response.json();
  const statusId = data?.status?.id ?? 13;
  const statusDesc = data?.status?.description || 'Unknown';
  const stdout = normalizeOutput(data.stdout);
  const stderr = normalizeOutput(data.stderr || data.compile_output || data.message || '');
  let verdict = mapJudge0StatusToVerdict(statusId, statusDesc);

  if (expectedOutput !== null && expectedOutput !== undefined && statusId === 3) {
    const matches = stdout === normalizeOutput(expectedOutput);
    verdict = matches ? 'Accepted' : 'Wrong Answer';
  }

  return {
    verdict,
    statusDescription: statusDesc,
    stdout,
    stderr,
    timeMs: data.time ? Math.round(Number(data.time) * 1000) : null,
    memoryKb: data.memory ? Number(data.memory) : null
  };
}

/**
 * Evaluates code against an ordered list of test cases.
 * Stops early on Compilation Error to conserve execution quota.
 * Strips stdout/stderr for hidden test cases so students can never inspect them.
 */
async function evaluateTestCases({ code, language, testCases, timeLimitSec, memoryLimitKb }) {
  const results = [];
  let passedCount = 0;
  let maxTimeMs = null;
  let maxMemoryKb = null;
  let overallVerdict = 'Accepted';
  let errorMessage = null;

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const run = await executeSingle({
      code,
      language,
      stdin: tc.input,
      expectedOutput: tc.expectedOutput,
      timeLimitSec,
      memoryLimitKb
    });

    const passed = run.verdict === 'Accepted';
    if (passed) passedCount += 1;
    else if (overallVerdict === 'Accepted') overallVerdict = run.verdict;

    if (run.timeMs !== null) maxTimeMs = maxTimeMs === null ? run.timeMs : Math.max(maxTimeMs, run.timeMs);
    if (run.memoryKb !== null) maxMemoryKb = maxMemoryKb === null ? run.memoryKb : Math.max(maxMemoryKb, run.memoryKb);

    results.push({
      label: tc.label || `Case ${i + 1}`,
      isHidden: Boolean(tc.isHidden),
      passed,
      status: run.verdict,
      timeMs: run.timeMs,
      memoryKb: run.memoryKb,
      stdout: tc.isHidden ? null : run.stdout,
      stderr: tc.isHidden ? null : run.stderr || null
    });

    if (run.verdict === 'Compilation Error') {
      errorMessage = run.stderr || 'Compilation failed';
      break;
    }
  }

  return {
    verdict: overallVerdict,
    passedCount,
    totalCount: testCases.length,
    executionTimeMs: maxTimeMs,
    memoryKb: maxMemoryKb,
    testResults: results,
    errorMessage
  };
}

module.exports = { executeSingle, evaluateTestCases, normalizeOutput };
