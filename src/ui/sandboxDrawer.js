import { SandboxRunner } from '../core/sandboxRunner.js';

export function createSandboxDrawer({ onCodeEdit } = {}) {
  const drawerEl = document.getElementById('sandbox-drawer');
  const resizerEl = document.getElementById('sandbox-resizer');
  const codeInput = document.getElementById('sandbox-code-input');
  const lineNumbersEl = document.getElementById('sandbox-line-numbers');
  const consoleOutputEl = document.getElementById('sandbox-console-output');
  const consoleStatusEl = document.getElementById('console-status');
  const execTimeEl = document.getElementById('sandbox-exec-time');
  const contextLabelEl = document.getElementById('sandbox-context-label');

  const runBtn = document.getElementById('sandbox-run-btn');
  const resetBtn = document.getElementById('sandbox-reset-btn');
  const clearBtn = document.getElementById('sandbox-clear-btn');
  const closeBtn = document.getElementById('sandbox-close-btn');

  const runner = new SandboxRunner();
  let activeContextKey = 'default';
  let originalSnippet = `// Welcome to Live Playground!\nconsole.log('Hello, 30 Days Of JavaScript!');`;

  codeInput.value = originalSnippet;
  updateLineNumbers();

  function updateLineNumbers() {
    const lines = (codeInput.value || '').split('\n').length;
    lineNumbersEl.textContent = Array.from({ length: lines }, (_, i) => i + 1).join('\n');
  }

  let saveTimer = null;
  codeInput.addEventListener('input', () => {
    updateLineNumbers();
    if (onCodeEdit && activeContextKey) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        onCodeEdit(activeContextKey, codeInput.value);
      }, 300);
    }
  });

  codeInput.addEventListener('scroll', () => {
    lineNumbersEl.scrollTop = codeInput.scrollTop;
  });

  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = codeInput.selectionStart;
      const end = codeInput.selectionEnd;
      codeInput.value = codeInput.value.slice(0, start) + '  ' + codeInput.value.slice(end);
      codeInput.selectionStart = codeInput.selectionEnd = start + 2;
      updateLineNumbers();
      onCodeEdit?.(activeContextKey, codeInput.value);
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runCurrentCode();
    }
  });

  runBtn.addEventListener('click', runCurrentCode);

  resetBtn.addEventListener('click', () => {
    runner.terminate();
    codeInput.value = originalSnippet;
    updateLineNumbers();
    onCodeEdit?.(activeContextKey, null);
    clearConsole();
    setStatus('Reset', '');
  });

  clearBtn.addEventListener('click', clearConsole);
  closeBtn.addEventListener('click', close);

  let isResizing = false;
  resizerEl?.addEventListener('mousedown', () => {
    isResizing = true;
    resizerEl.classList.add('dragging');
    document.body.style.userSelect = 'none';
  });

  window.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const newWidth = window.innerWidth - e.clientX;
    const clamped = Math.max(320, Math.min(window.innerWidth * 0.72, newWidth));
    drawerEl.style.width = `${clamped}px`;
  });

  window.addEventListener('mouseup', () => {
    if (!isResizing) return;
    isResizing = false;
    resizerEl.classList.remove('dragging');
    document.body.style.userSelect = '';
  });

  function setContext({ contextKey, label, starterCode, savedCode }) {
    activeContextKey = contextKey;
    contextLabelEl.textContent = label || 'Playground';
    originalSnippet = (starterCode || '').trim() || `// ${label}\n// Write JavaScript here and press Run (Ctrl+Enter)\n`;
    codeInput.value = typeof savedCode === 'string' ? savedCode : originalSnippet;
    updateLineNumbers();
    consoleOutputEl.innerHTML = '<div class="console-placeholder">Loaded code for <strong>' + escapeHtml(label || 'this step') + '</strong>. Press "▶ Run" (Ctrl+Enter).</div>';
    execTimeEl.textContent = '';
    setStatus('Ready', '');
  }

  function open(code = null, autoRun = false, label = null) {
    drawerEl.classList.remove('hidden');
    if (label) {
      contextLabelEl.textContent = label;
    }
    if (typeof code === 'string') {
      originalSnippet = code.trim();
      codeInput.value = originalSnippet;
      updateLineNumbers();
    }
    if (autoRun) {
      runCurrentCode();
    }
  }

  function close() {
    runner.terminate();
    drawerEl.classList.add('hidden');
  }

  function toggle() {
    if (drawerEl.classList.contains('hidden')) {
      open();
    } else {
      close();
    }
  }

  function setVisible(show) {
    if (show) drawerEl.classList.remove('hidden');
    else close();
  }

  function getCode() {
    return codeInput.value;
  }

  function setCode(code) {
    codeInput.value = code;
    updateLineNumbers();
    onCodeEdit?.(activeContextKey, code);
  }

  function clearConsole() {
    consoleOutputEl.innerHTML = '<div class="console-placeholder">Console cleared.</div>';
    execTimeEl.textContent = '';
  }

  function setStatus(label, cls) {
    consoleStatusEl.textContent = label;
    consoleStatusEl.className = `console-status${cls ? ' ' + cls : ''}`;
  }

  function appendConsoleLine(level, text) {
    const placeholder = consoleOutputEl.querySelector('.console-placeholder');
    if (placeholder) placeholder.remove();

    const line = document.createElement('div');
    line.className = `console-line ${level}`;
    line.textContent = text;
    consoleOutputEl.appendChild(line);
    consoleOutputEl.scrollTop = consoleOutputEl.scrollHeight;
  }

  function runCurrentCode() {
    const code = codeInput.value;
    consoleOutputEl.innerHTML = '';
    setStatus('Running...', 'running');
    execTimeEl.textContent = '';

    let hadLogs = false;

    runner.run(code, {
      onLog: ({ level, text }) => {
        hadLogs = true;
        appendConsoleLine(level, text);
      },
      onComplete: (ms) => {
        if (!hadLogs) {
          appendConsoleLine('info', '✓ Executed with no console output.');
        }
        setStatus('Done', 'ok');
        execTimeEl.textContent = `${ms} ms`;
      },
      onError: (errMsg, ms) => {
        appendConsoleLine('error', errMsg);
        setStatus('Error', 'err');
        execTimeEl.textContent = `${ms} ms`;
      },
    });
  }

  function runTests(tests, { onResults, onError } = {}) {
    drawerEl.classList.remove('hidden');
    const code = codeInput.value;
    consoleOutputEl.innerHTML = '';
    setStatus('Testing...', 'running');
    execTimeEl.textContent = '';

    let hadLogs = false;

    runner.runWithTests(code, tests, {
      onLog: ({ level, text }) => {
        hadLogs = true;
        appendConsoleLine(level, text);
      },
      onTestResults: (results, ms) => {
        const passed = results.filter((r) => r.passed).length;
        if (!hadLogs) {
          appendConsoleLine('info', `Tests complete: ${passed}/${results.length} passed.`);
        }
        setStatus(passed === results.length ? 'All Passed' : `${passed}/${results.length} Passed`, passed === results.length ? 'ok' : 'err');
        execTimeEl.textContent = `${ms} ms`;
        onResults?.(results);
      },
      onError: (errMsg, ms) => {
        appendConsoleLine('error', errMsg);
        setStatus('Error', 'err');
        execTimeEl.textContent = `${ms} ms`;
        onError?.(errMsg);
      },
    });
  }

  return { open, close, toggle, setVisible, setContext, getCode, setCode, runTests };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
