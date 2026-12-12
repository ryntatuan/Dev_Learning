/**
 * Lazy-loaded Pyodide (Python WebAssembly) Web Worker runner.
 * Only loads Pyodide from jsDelivr CDN when a Python lesson is executed.
 */
const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';

export class PyodideRunner {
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
    return this._execute(code, null, callbacks);
  }

  runWithTests(code, tests, callbacks = {}) {
    return this._execute(code, tests, callbacks);
  }

  _execute(code, tests, { onLog, onComplete, onTestResults, onError, timeoutMs = 20000 } = {}) {
    this.terminate();
    const runId = ++this.activeRunId;
    const startedAt = performance.now();

    const workerCode = `
      importScripts('${PYODIDE_INDEX_URL}pyodide.js');
      let pyodideReady = null;
      async function getPy() {
        if (!pyodideReady) {
          self.postMessage({ type: 'console', level: 'info', text: 'Đang khởi tạo Python (Pyodide WASM)...' });
          pyodideReady = loadPyodide({ indexURL: '${PYODIDE_INDEX_URL}' });
        }
        return pyodideReady;
      }

      self.onmessage = async (e) => {
        const { userCode, tests } = e.data;
        try {
          const py = await getPy();
          py.setStdout({ batched: (txt) => self.postMessage({ type: 'console', level: 'log', text: txt }) });
          py.setStderr({ batched: (txt) => self.postMessage({ type: 'console', level: 'error', text: txt }) });

          await py.runPythonAsync(userCode);

          if (Array.isArray(tests) && tests.length > 0) {
            const results = [];
            for (const t of tests) {
              try {
                await py.runPythonAsync(t.check);
                results.push({ name: t.name, passed: true, message: 'Passed' });
              } catch (err) {
                results.push({ name: t.name, passed: false, message: err.message || String(err) });
              }
            }
            self.postMessage({ type: 'testResults', results });
          } else {
            self.postMessage({ type: 'done' });
          }
        } catch (err) {
          self.postMessage({ type: 'error', message: err.message || String(err) });
        }
      };
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    this.worker = worker;
    URL.revokeObjectURL(url);

    let finished = false;
    const finish = (status, payload) => {
      if (finished || runId !== this.activeRunId) return;
      finished = true;
      clearTimeout(this.timeoutId);
      const ms = Math.round(performance.now() - startedAt);
      if (status === 'error') onError?.(payload, ms);
      else if (status === 'tests') onTestResults?.(payload, ms);
      else onComplete?.(ms);
    };

    this.timeoutId = setTimeout(() => {
      this.terminate();
      finish('error', 'Python execution timed out.');
    }, timeoutMs);

    worker.onmessage = (e) => {
      if (runId !== this.activeRunId) return;
      const { type, level, text, message, results } = e.data || {};
      if (type === 'console') onLog?.({ level, text });
      else if (type === 'testResults') finish('tests', results || []);
      else if (type === 'error') finish('error', message);
      else if (type === 'done') finish('done');
    };

    worker.onerror = (err) => finish('error', err.message || 'Python Worker Error');
    worker.postMessage({ userCode: code, tests });
  }
}
