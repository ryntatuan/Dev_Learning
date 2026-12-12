/**
 * Lazy-loaded Pyodide (Python WebAssembly) Web Worker runner.
 * Reuses a single serialized Pyodide worker across runs so WASM (~10 MB) isn't reloaded every click.
 */
const PYODIDE_INDEX_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/';

export class PyodideRunner {
  constructor() {
    this.worker = null;
    this.timeoutId = null;
    this.activeRunId = 0;
    this.busy = false;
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
    this.busy = false;
  }

  _ensureWorker() {
    if (this.worker) return this.worker;

    const workerCode = `
      importScripts('${PYODIDE_INDEX_URL}pyodide.js');
      let pyodideReady = null;
      async function getPy() {
        if (!pyodideReady) {
          self.postMessage({ type: 'console', level: 'info', text: 'Initializing Python (Pyodide WASM)...' });
          pyodideReady = loadPyodide({ indexURL: '${PYODIDE_INDEX_URL}' });
        }
        return pyodideReady;
      }

      async function handleTask(payload) {
        const { runId, userCode, tests } = payload;
        let scope = null;
        try {
          const py = await getPy();
          py.setStdout({ batched: (txt) => self.postMessage({ runId, type: 'console', level: 'log', text: txt }) });
          py.setStderr({ batched: (txt) => self.postMessage({ runId, type: 'console', level: 'error', text: txt }) });

          scope = py.globals.get('dict')();
          await py.runPythonAsync(userCode, { globals: scope });

          if (Array.isArray(tests) && tests.length > 0) {
            const results = [];
            for (const t of tests) {
              try {
                await py.runPythonAsync(t.check, { globals: scope });
                results.push({ name: t.name, passed: true, message: 'Passed' });
              } catch (err) {
                results.push({ name: t.name, passed: false, message: err.message || String(err) });
              }
            }
            self.postMessage({ runId, type: 'testResults', results });
          } else {
            self.postMessage({ runId, type: 'done' });
          }
        } catch (err) {
          self.postMessage({ runId, type: 'error', message: err.message || String(err) });
        } finally {
          if (scope) {
            try { scope.destroy(); } catch {}
          }
        }
      }

      // Serialize executions inside the shared worker to avoid concurrent namespace mutation
      let queue = Promise.resolve();
      self.onmessage = (e) => {
        queue = queue.then(() => handleTask(e.data)).catch(() => {});
      };
    `;

    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    this.worker = worker;
    return worker;
  }

  run(code, callbacks = {}) {
    return this._execute(code, null, callbacks);
  }

  runWithTests(code, tests, callbacks = {}) {
    return this._execute(code, tests, callbacks);
  }

  _execute(code, tests, { onLog, onComplete, onTestResults, onError, timeoutMs = 20000 } = {}) {
    if (this.busy) {
      onError?.('Another Python run is already in progress.');
      return;
    }
    this.busy = true;
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    const runId = ++this.activeRunId;
    const startedAt = performance.now();
    let worker;
    try {
      worker = this._ensureWorker();
    } catch (err) {
      this.busy = false;
      onError?.(err?.message || 'Could not start Python worker.');
      return;
    }

    let finished = false;
    const finish = (status, payload) => {
      if (finished || runId !== this.activeRunId) return;
      finished = true;
      this.busy = false;
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
      const ms = Math.round(performance.now() - startedAt);
      if (status === 'error') onError?.(payload, ms);
      else if (status === 'tests') onTestResults?.(payload, ms);
      else onComplete?.(ms);
    };

    worker.onmessage = (e) => {
      const msg = e.data;
      if (!msg || (msg.runId !== undefined && msg.runId !== runId)) return;
      if (msg.type === 'console') onLog?.({ level: msg.level, text: msg.text });
      else if (msg.type === 'testResults') finish('tests', msg.results);
      else if (msg.type === 'done') finish('done');
      else if (msg.type === 'error') finish('error', msg.message);
    };

    worker.onerror = (err) => {
      this.terminate();
      finish('error', err.message || 'Pyodide Worker error');
    };

    this.timeoutId = setTimeout(() => {
      this.terminate();
      finish('error', `Python execution timed out after ${timeoutMs / 1000}s`);
    }, timeoutMs);

    try {
      worker.postMessage({ runId, userCode: code, tests });
    } catch (err) {
      this.terminate();
      finish('error', err?.message || 'Could not send code to Python worker.');
    }
  }
}
