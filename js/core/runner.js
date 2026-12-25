/**
 * Reusable in-browser JavaScript test runner.
 * Evaluates user-edited JavaScript functions against structured test cases
 * from problem JSON files, captures console output, and reports elapsed ms.
 */

function deepEqual(actual, expected, mode) {
  if (mode === 'pair-unordered' && Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) return false;
    const a = [...actual].sort((x, y) => x - y);
    const b = [...expected].sort((x, y) => x - y);
    return a.every((v, idx) => v === b[idx]);
  }
  return JSON.stringify(actual) === JSON.stringify(expected);
}

export function formatValue(val) {
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

export function runJavaScriptTests(code, sandboxSpec) {
  const logs = [];
  const customConsole = {
    log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? formatValue(a) : String(a))).join(' ')),
    warn: (...args) => logs.push(`[warn] ${args.map(String).join(' ')}`),
    error: (...args) => logs.push(`[error] ${args.map(String).join(' ')}`)
  };

  const start = performance.now();
  let userFn;

  try {
    const factory = new Function(
      'console',
      `"use strict";\n${code}\nreturn typeof ${sandboxSpec.fnName} === 'function' ? ${sandboxSpec.fnName} : null;`
    );
    userFn = factory(customConsole);
    if (!userFn) {
      throw new Error(`Function "${sandboxSpec.fnName}" was not found. Keep its signature intact.`);
    }
  } catch (err) {
    return {
      compileError: err.message,
      elapsedMs: Number((performance.now() - start).toFixed(2)),
      results: [],
      passed: 0,
      total: sandboxSpec.testCases.length,
      allPassed: false,
      logs
    };
  }

  let passed = 0;
  const results = sandboxSpec.testCases.map((tc) => {
    try {
      const clonedArgs = structuredClone(tc.args);
      const actual = userFn(...clonedArgs);
      const ok = deepEqual(actual, tc.expected, tc.compareMode);
      if (ok) passed += 1;
      return {
        label: tc.label,
        ok,
        detail: ok
          ? `Got ${formatValue(actual)}`
          : `Expected ${formatValue(tc.expected)}, got ${formatValue(actual)}`
      };
    } catch (runtimeErr) {
      return {
        label: tc.label,
        ok: false,
        detail: `Runtime error: ${runtimeErr.message}`
      };
    }
  });

  const total = sandboxSpec.testCases.length;
  return {
    compileError: null,
    elapsedMs: Number((performance.now() - start).toFixed(2)),
    results,
    passed,
    total,
    allPassed: passed === total,
    logs
  };
}

/**
 * Freeform in-browser JavaScript runner for the Code Playground.
 * Captures console.log / warn / error / info output, measures execution time,
 * and surfaces runtime or syntax errors cleanly without throwing.
 */
export function runFreeformJavaScript(code) {
  const entries = [];
  const serialize = (args) =>
    args
      .map((a) => {
        if (typeof a === 'string') return a;
        if (a instanceof Error) return `${a.name}: ${a.message}`;
        if (a === undefined) return 'undefined';
        try {
          return JSON.stringify(a, null, 2);
        } catch {
          return String(a);
        }
      })
      .join(' ');

  const customConsole = {
    log: (...args) => entries.push({ level: 'log', text: serialize(args) }),
    info: (...args) => entries.push({ level: 'info', text: serialize(args) }),
    warn: (...args) => entries.push({ level: 'warn', text: serialize(args) }),
    error: (...args) => entries.push({ level: 'error', text: serialize(args) }),
    clear: () => { entries.length = 0; }
  };

  const start = performance.now();
  try {
    const fn = new Function('console', `"use strict";\n${code}`);
    const returnValue = fn(customConsole);
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    return { ok: true, entries, returnValue, error: null, elapsedMs };
  } catch (err) {
    const elapsedMs = Number((performance.now() - start).toFixed(2));
    return { ok: false, entries, returnValue: undefined, error: `${err.name}: ${err.message}`, elapsedMs };
  }
}
