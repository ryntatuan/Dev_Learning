import { ASSERTION_HELPER_SOURCE } from './testRunner.js';

/**
 * Executes JavaScript code safely inside an isolated Web Worker thread.
 * Supports both free Playground execution and Auto-Graded test execution.
 */
export class SandboxRunner {
  constructor() {
    this.worker = null;
    this.timeoutId = null;
    this.activeRunId = 0;
  }

  terminate() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
  }

  run(code, callbacks = {}) {
    return this._executeWorker(buildWorkerSource(code, null), callbacks);
  }

  runWithTests(code, tests, callbacks = {}) {
    return this._executeWorker(buildWorkerSource(code, tests), callbacks);
  }

  _executeWorker(workerSource, { onLog, onComplete, onTestResults, onError, timeoutMs = 3500 } = {}) {
    this.terminate();
    const runId = ++this.activeRunId;
    const startedAt = performance.now();

    const blob = new Blob([workerSource], { type: 'application/javascript' });
    const blobUrl = URL.createObjectURL(blob);

    const worker = new Worker(blobUrl);
    this.worker = worker;
    URL.revokeObjectURL(blobUrl);

    let finished = false;

    const finish = (status, payload = null) => {
      if (finished || runId !== this.activeRunId) return;
      finished = true;
      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      const elapsedMs = Math.round(performance.now() - startedAt);
      if (status === 'error' && onError) {
        onError(payload, elapsedMs);
      } else if (status === 'tests' && onTestResults) {
        onTestResults(payload, elapsedMs);
      } else if (onComplete) {
        onComplete(elapsedMs);
      }
    };

    this.timeoutId = setTimeout(() => {
      if (runId !== this.activeRunId || finished) return;
      this.terminate();
      finish('error', `Execution timed out after ${timeoutMs / 1000}s (possible infinite loop). Sandbox reset.`);
    }, timeoutMs);

    worker.onmessage = (event) => {
      if (runId !== this.activeRunId) return;
      const { type, level, text, message, results } = event.data || {};
      if (type === 'console' && onLog) {
        onLog({ level, text });
      } else if (type === 'testResults') {
        finish('tests', results || []);
      } else if (type === 'error') {
        finish('error', message);
      } else if (type === 'done') {
        finish('done');
      }
    };

    worker.onerror = (err) => {
      if (runId !== this.activeRunId) return;
      finish('error', err.message || 'Runtime Error');
    };
  }
}

function buildWorkerSource(userCode, tests) {
  let combinedBody = userCode;

  if (Array.isArray(tests) && tests.length > 0) {
    const testCasesCode = tests
      .map((t) => {
        const nameLit = JSON.stringify(t.name);
        return `
        try {
          await (async () => { ${t.check} })();
          __testResults.push({ name: ${nameLit}, passed: true, message: 'Passed' });
        } catch (__testErr) {
          __testResults.push({ name: ${nameLit}, passed: false, message: __testErr && __testErr.message ? __testErr.message : String(__testErr) });
        }`;
      })
      .join('\n');

    combinedBody = `
      ${ASSERTION_HELPER_SOURCE}
      const __testResults = [];
      ${userCode}
      ;
      ${testCasesCode}
      self.postMessage({ type: 'testResults', results: __testResults });
    `;
  }

  const serializedCode = JSON.stringify(combinedBody);
  const hasTests = Array.isArray(tests) && tests.length > 0;

  return `
    const formatValue = (val, depth = 0) => {
      if (val === null) return 'null';
      if (val === undefined) return 'undefined';
      if (typeof val === 'string') return depth === 0 ? val : JSON.stringify(val);
      if (typeof val === 'number' || typeof val === 'boolean' || typeof val === 'bigint') return String(val);
      if (typeof val === 'symbol') return val.toString();
      if (typeof val === 'function') return '[Function: ' + (val.name || 'anonymous') + ']';
      if (val instanceof Error) return val.name + ': ' + val.message;
      if (val instanceof RegExp || val instanceof Date) return val.toString();
      if (depth > 3) return '[Object]';
      if (val instanceof Set) {
        return 'Set(' + val.size + ') { ' + Array.from(val).map((v) => formatValue(v, depth + 1)).join(', ') + ' }';
      }
      if (val instanceof Map) {
        return 'Map(' + val.size + ') { ' + Array.from(val.entries()).map(([k, v]) => formatValue(k, depth + 1) + ' => ' + formatValue(v, depth + 1)).join(', ') + ' }';
      }
      if (Array.isArray(val)) {
        return '[' + val.map((v) => formatValue(v, depth + 1)).join(', ') + ']';
      }
      try {
        const keys = Object.keys(val);
        if (keys.length === 0) return '{}';
        const pairs = keys.map((k) => k + ': ' + formatValue(val[k], depth + 1));
        return '{ ' + pairs.join(', ') + ' }';
      } catch {
        return String(val);
      }
    };

    const __logs = [];
    const emit = (level, args) => {
      const text = args.map((a) => formatValue(a, 0)).join(' ');
      __logs.push({ level, text });
      self.postMessage({ type: 'console', level, text });
    };

    const timers = new Map();
    const counters = new Map();

    self.console = {
      log: (...args) => emit('log', args),
      info: (...args) => emit('info', args),
      warn: (...args) => emit('warn', args),
      error: (...args) => emit('error', args),
      assert: (cond, ...args) => {
        if (!cond) emit('error', ['Assertion failed:', ...(args.length ? args : ['console.assert'])]);
      },
      table: (data) => {
        if (Array.isArray(data) || (data && typeof data === 'object')) {
          try {
            emit('log', [JSON.stringify(data, null, 2)]);
            return;
          } catch {}
        }
        emit('log', [data]);
      },
      clear: () => {},
      time: (label = 'default') => timers.set(label, performance.now()),
      timeEnd: (label = 'default') => {
        const start = timers.get(label);
        if (start !== undefined) {
          emit('info', [label + ': ' + (performance.now() - start).toFixed(2) + ' ms']);
          timers.delete(label);
        }
      },
      count: (label = 'default') => {
        const next = (counters.get(label) || 0) + 1;
        counters.set(label, next);
        emit('info', [label + ': ' + next]);
      },
      group: (label = '') => { if (label) emit('info', ['▼ ' + label]); },
      groupEnd: () => {},
    };

    self.alert = (...args) => emit('info', ['[alert]', ...args]);
    self.confirm = (msg) => { emit('warn', ['[confirm stub -> true]', msg]); return true; };
    self.prompt = (msg, defVal = 'sample') => { emit('warn', ['[prompt stub -> "' + defVal + '"]', msg]); return defVal; };
    self.__getConsoleLogs = () => __logs.map((l) => l.text);

    (async () => {
      try {
        const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
        const fn = new AsyncFunction(${serializedCode});
        await fn();
        ${hasTests ? '' : "self.postMessage({ type: 'done' });"}
      } catch (err) {
        self.postMessage({
          type: 'error',
          message: (err && err.name ? err.name + ': ' : '') + (err && err.message ? err.message : String(err))
        });
      }
    })();
  `;
}
