import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Play, RotateCcw, Trash2, X } from 'lucide-react';
import { SandboxRunner } from '../../engines/sandboxRunner.js';
import { PyodideRunner } from '../../engines/pyodideRunner.js';
import { useT } from '../../config/i18n.js';

export function SandboxDrawer({
  visible,
  runnerType = 'js-worker',
  contextLabel = 'Playground',
  code,
  starterCode,
  autoRunSignal,
  onChangeCode,
  onResetCode,
  onClose,
}) {
  const { t } = useT();
  const [logs, setLogs] = useState([]);
  const [status, setStatus] = useState({ label: t('sandboxStatusReady'), cls: '' });
  const [execTime, setExecTime] = useState('');
  const [drawerWidth, setDrawerWidth] = useState(null);

  const textareaRef = useRef(null);
  const lineNumbersRef = useRef(null);
  const jsRunnerRef = useRef(null);
  const pyRunnerRef = useRef(null);

  useEffect(() => {
    jsRunnerRef.current = new SandboxRunner();
    pyRunnerRef.current = new PyodideRunner();
    return () => {
      jsRunnerRef.current?.terminate();
      pyRunnerRef.current?.terminate();
    };
  }, []);

  const runCode = () => {
    if (runnerType === 'go-external') {
      window.open('https://go.dev/play/', '_blank', 'noopener,noreferrer');
      return;
    }

    const runner = runnerType === 'pyodide' ? pyRunnerRef.current : jsRunnerRef.current;
    if (!runner) return;

    setLogs([]);
    setStatus({ label: t('sandboxStatusRunning'), cls: 'running' });
    setExecTime('');

    let hasOutput = false;
    runner.run(code, {
      onLog: ({ level, text }) => {
        hasOutput = true;
        setLogs((prev) => [...prev, { level, text }]);
      },
      onComplete: (ms) => {
        if (!hasOutput) {
          setLogs((prev) => [...prev, { level: 'info', text: '✓ Executed cleanly (no console output).' }]);
        }
        setStatus({ label: t('sandboxStatusDone'), cls: 'ok' });
        setExecTime(`${ms} ms`);
      },
      onError: (errMsg, ms) => {
        setLogs((prev) => [...prev, { level: 'error', text: errMsg }]);
        setStatus({ label: t('sandboxStatusError'), cls: 'err' });
        setExecTime(`${ms} ms`);
      },
    });
  };

  useEffect(() => {
    if (autoRunSignal > 0 && visible) {
      runCode();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunSignal]);

  if (!visible) return null;

  const lineCount = Math.max(1, String(code || '').split('\n').length);
  const lineNums = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

  const startResize = () => {
    const onMove = (e) => {
      const nextW = Math.max(320, Math.min(window.innerWidth * 0.7, window.innerWidth - e.clientX));
      setDrawerWidth(nextW);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <aside
      className="sandbox-drawer"
      style={drawerWidth ? { width: `${drawerWidth}px` } : undefined}
      aria-label={t('sandboxTitle')}
    >
      <div className="sandbox-resizer" onMouseDown={startResize} title="Drag to resize" />

      <div className="sandbox-header">
        <div className="sandbox-title-group">
          <span className="sandbox-dot" />
          <strong>
            {runnerType === 'pyodide'
              ? t('sandboxPythonTitle')
              : runnerType === 'go-external'
                ? t('sandboxGoTitle')
                : t('sandboxTitle')}
          </strong>
          <span className="sandbox-context-pill">{contextLabel}</span>
          {execTime && <span className="exec-time">{execTime}</span>}
        </div>

        <div className="sandbox-controls">
          {runnerType === 'go-external' ? (
            <button type="button" className="btn btn-success btn-sm" onClick={runCode}>
              <ExternalLink size={14} /> Open Go Playground
            </button>
          ) : (
            <button type="button" className="btn btn-success btn-sm" onClick={runCode} title="Ctrl + Enter">
              <Play size={14} /> {t('sandboxRun')}
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              jsRunnerRef.current?.terminate();
              pyRunnerRef.current?.terminate();
              onResetCode?.(starterCode || '');
              setLogs([]);
              setStatus({ label: t('sandboxStatusReset'), cls: '' });
            }}
          >
            <RotateCcw size={14} /> {t('sandboxReset')}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogs([])}>
            <Trash2 size={14} />
          </button>
          <button type="button" className="icon-btn" aria-label={t('closeLabel')} onClick={onClose}>
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="sandbox-editor-wrap">
        <div className="editor-label">
          <span>
            {runnerType === 'pyodide'
              ? t('sandboxPythonEditor')
              : runnerType === 'go-external'
                ? t('sandboxGoEditor')
                : t('sandboxJsEditor')}
          </span>
          <span className="shortcut-hint">{t('sandboxShortcutHint')}</span>
        </div>
        <div className="code-editor-shell">
          <pre ref={lineNumbersRef} className="line-numbers" aria-hidden="true">
            {lineNums}
          </pre>
          <textarea
            ref={textareaRef}
            className="code-textarea"
            spellCheck={false}
            value={code}
            onChange={(e) => onChangeCode?.(e.target.value)}
            onScroll={() => {
              if (lineNumbersRef.current && textareaRef.current) {
                lineNumbersRef.current.scrollTop = textareaRef.current.scrollTop;
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const ta = textareaRef.current;
                const s = ta.selectionStart;
                const end = ta.selectionEnd;
                const next = code.slice(0, s) + '  ' + code.slice(end);
                onChangeCode?.(next);
                requestAnimationFrame(() => {
                  ta.selectionStart = ta.selectionEnd = s + 2;
                });
              } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                runCode();
              }
            }}
          />
        </div>
      </div>

      <div className="sandbox-console-wrap">
        <div className="console-header">
          <span>{t('sandboxConsole')}</span>
          <span className={`console-status ${status.cls}`}>{status.label}</span>
        </div>
        <div className="console-output">
          {logs.length === 0 ? (
            <div className="console-placeholder">{t('sandboxReady')}</div>
          ) : (
            logs.map((l, i) => (
              <div key={i} className={`console-line ${l.level}`}>
                {l.text}
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
