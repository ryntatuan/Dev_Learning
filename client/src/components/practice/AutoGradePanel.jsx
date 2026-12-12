import { useEffect, useMemo, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import { CheckCircle2, Eye, Lightbulb, Play, XCircle } from 'lucide-react';
import { SandboxRunner } from '../../engines/sandboxRunner.js';
import { PyodideRunner } from '../../engines/pyodideRunner.js';
import { useT } from '../../config/i18n.js';

export function AutoGradePanel({
  challenges,
  completedIds,
  runnerType = 'js-worker',
  currentCode,
  onSelectChallenge,
  onLoadSolution,
  onChallengePassed,
}) {
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const [revealedHints, setRevealedHints] = useState(0);
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState(null);
  const [runtimeError, setRuntimeError] = useState(null);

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

  useEffect(() => {
    setIdx(0);
    setRevealedHints(0);
    setResults(null);
    setRuntimeError(null);
  }, [challenges]);

  if (!challenges || challenges.length === 0) return null;
  const ch = challenges[idx] || challenges[0];
  const solvedSet = new Set(completedIds || []);
  const isSolved = solvedSet.has(ch.id);

  const sanitizedPrompt = useMemo(
    () => DOMPurify.sanitize(ch.prompt || ''),
    [ch.prompt]
  );

  const switchIdx = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= challenges.length) return;
    setIdx(nextIdx);
    setRevealedHints(0);
    setResults(null);
    setRuntimeError(null);
    onSelectChallenge?.(challenges[nextIdx], nextIdx);
  };

  const handleRunTests = () => {
    setTesting(true);
    setResults(null);
    setRuntimeError(null);

    const runner = runnerType === 'pyodide' ? pyRunnerRef.current : jsRunnerRef.current;
    runner.runWithTests(currentCode, ch.tests, {
      onTestResults: (res) => {
        setTesting(false);
        setResults(res);
        if (res.length > 0 && res.every((r) => r.passed)) {
          onChallengePassed?.(ch.id);
        }
      },
      onError: (errMsg) => {
        setTesting(false);
        setRuntimeError(errMsg);
      },
    });
  };

  const passedCount = results ? results.filter((r) => r.passed).length : 0;
  const allOk = results && results.length > 0 && passedCount === results.length;

  return (
    <div>
      <div className="subview-bar">
        <div className="step-controls-left">
          <span className="group-badge">{ch.level}</span>
          <select
            className="step-select"
            value={idx}
            onChange={(e) => switchIdx(Number(e.target.value))}
          >
            {challenges.map((c, i) => (
              <option key={c.id} value={i}>
                {solvedSet.has(c.id) ? '✓ ' : ''}{i + 1}. {c.title}
              </option>
            ))}
          </select>
          <span className="badge-muted">
            {t('autoGradeSolved', {
              done: challenges.filter((c) => solvedSet.has(c.id)).length,
              total: challenges.length,
            })}
          </span>
        </div>
      </div>

      <div className="segmented-progress">
        {challenges.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className={`seg-dot${solvedSet.has(c.id) ? ' visited' : ''}${i === idx ? ' active' : ''}`}
            onClick={() => switchIdx(i)}
            title={c.title}
          />
        ))}
      </div>

      <div className="step-card-wrap">
        <div className="step-heading-row exercise-header-row">
          <div>
            <span className="step-counter-pill">
              {t('autoGradeCounter', { index: idx + 1, total: challenges.length })}
            </span>
            <h2 className="step-title">{ch.title}</h2>
          </div>
          <span className={`auto-status-badge${isSolved ? ' passed' : ''}`}>
            {isSolved ? t('autoGradePassed') : t('autoGradePending')}
          </span>
        </div>

        <div className="markdown-body" dangerouslySetInnerHTML={{ __html: sanitizedPrompt }} />

        <div className="auto-action-bar">
          <button type="button" className="btn btn-success" disabled={testing} onClick={handleRunTests}>
            <Play size={14} /> {testing ? t('sandboxRunning') : t('autoGradeRunTests')}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={!ch.hints?.length || revealedHints >= ch.hints.length}
            onClick={() => setRevealedHints((n) => Math.min(ch.hints.length, n + 1))}
          >
            <Lightbulb size={14} />{' '}
            {t('autoGradeHints', {
              shown: revealedHints,
              total: ch.hints?.length || 0,
            })}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              if (window.confirm(t('autoGradeConfirmSolution'))) {
                onLoadSolution?.(ch.solution);
              }
            }}
          >
            <Eye size={14} /> {t('autoGradeShowSolution')}
          </button>
        </div>

        {revealedHints > 0 && (
          <div className="hints-box">
            {ch.hints.slice(0, revealedHints).map((h, i) => (
              <div key={i}>
                <strong>{t('autoGradeHintLabel', { index: i + 1 })}</strong> {h}
              </div>
            ))}
          </div>
        )}

        {runtimeError && (
          <div className="test-error" style={{ marginTop: 14 }}>
            {t('autoGradeRuntimeError')} {runtimeError}
          </div>
        )}

        {results && (
          <div className="test-results-box">
            <div className={`test-summary ${allOk ? 'all-pass' : 'has-fail'}`}>
              {allOk
                ? t('autoGradeAllPass')
                : t('autoGradeSomeFail', { passed: passedCount, total: results.length })}
            </div>
            <div className="test-list">
              {results.map((r, i) => (
                <div key={i} className={`test-row ${r.passed ? 'pass' : 'fail'}`}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {r.passed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                    <strong>{r.name}</strong>
                  </div>
                  {!r.passed && <div className="test-fail-msg">{r.message}</div>}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="step-footer-nav">
          <button type="button" className="btn btn-outline" disabled={idx === 0} onClick={() => switchIdx(idx - 1)}>
            {t('autoGradePrevious')}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={idx >= challenges.length - 1}
            onClick={() => switchIdx(idx + 1)}
          >
            {t('autoGradeNext')}
          </button>
        </div>
      </div>
    </div>
  );
}
