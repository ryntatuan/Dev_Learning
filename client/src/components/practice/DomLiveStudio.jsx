import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trash2 } from 'lucide-react';
import { fetchCourseDataset } from '../../services/courseService.js';
import { useT } from '../../config/i18n.js';

export function DomLiveStudio({
  course,
  lesson,
  template,
  savedBuffers,
  onSaveBuffers,
  onResetBuffers,
}) {
  const { t } = useT();
  const [lang, setLang] = useState('js');
  const [buffers, setBuffers] = useState({ html: '', css: '', js: '' });
  const [logs, setLogs] = useState([]);
  const [srcdoc, setSrcdoc] = useState('');

  const tokenRef = useRef(0);
  const taRef = useRef(null);
  const lnRef = useRef(null);
  const iframeRef = useRef(null);

  useEffect(() => {
    if (!template) return;
    const initial = savedBuffers && typeof savedBuffers === 'object'
      ? { html: savedBuffers.html || template.html, css: savedBuffers.css || template.css, js: savedBuffers.js || template.js }
      : { html: template.html, css: template.css, js: template.js };
    setBuffers(initial);
    setLang('js');
    runPreview(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, lesson?.id, template]);

  useEffect(() => {
    const onMsg = (e) => {
      const msg = e.data;
      if (e.source !== iframeRef.current?.contentWindow) return;
      if (!msg || msg.source !== 'dev-hub-dom-preview' || msg.token !== tokenRef.current) return;
      setLogs((prev) => [...prev, { level: msg.level || 'log', text: msg.text }]);
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  const runPreview = async (buf = buffers) => {
    if (!template) return;
    const token = ++tokenRef.current;
    setLogs([]);

    let dataScript = '';
    if (template.needsCountriesData && course?.sharedDatasets?.countries) {
      dataScript = await fetchCourseDataset(course.id, course.sharedDatasets.countries);
    }

    const safeJs = (buf.js || '').replace(/<\/script>/gi, '<\\/script>');
    const safeData = (dataScript || '').replace(/<\/script>/gi, '<\\/script>');

    setSrcdoc(`<!DOCTYPE html>
<html>
<head><meta charset="UTF-8" /><style>${buf.css || ''}</style></head>
<body>
${buf.html || ''}
<script>
(function() {
  const token = ${token};
  const send = (level, args) => {
    const text = args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' ');
    window.parent.postMessage({ source: 'dev-hub-dom-preview', token, level, text }, '*');
  };
  console.log = (...a) => send('log', a);
  console.warn = (...a) => send('warn', a);
  console.error = (...a) => send('error', a);
  window.addEventListener('error', (e) => send('error', [e.message || 'Runtime Error']));
})();
</script>
${safeData ? `<script>${safeData}</script>` : ''}
<script>
try { ${safeJs} } catch (err) { console.error(err.name + ': ' + err.message); }
</script>
</body>
</html>`);
  };

  if (!template) return null;

  const activeText = buffers[lang] || '';
  const lineCount = Math.max(1, activeText.split('\n').length);

  const updateBuffer = (val) => {
    const next = { ...buffers, [lang]: val };
    setBuffers(next);
    onSaveBuffers?.(next);
  };

  return (
    <div className="dom-studio">
      <div className="dom-studio-header">
        <div>
          <h2 className="step-title">{template.title}</h2>
          <p className="quiz-sub">{template.description}</p>
        </div>
        <div className="dom-studio-actions">
          <button type="button" className="btn btn-success btn-sm" onClick={() => runPreview(buffers)}>
            <Play size={14} /> {t('domRunPreview')} (Ctrl+Enter)
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const resetBuf = { html: template.html, css: template.css, js: template.js };
              setBuffers(resetBuf);
              onResetBuffers?.();
              runPreview(resetBuf);
            }}
          >
            <RotateCcw size={14} /> {t('domResetTemplate')}
          </button>
        </div>
      </div>

      <div className="dom-split-grid">
        <div className="dom-editor-pane">
          <div className="dom-lang-tabs">
            {['html', 'css', 'js'].map((l) => (
              <button
                key={l}
                type="button"
                className={`dom-code-tab${lang === l ? ' active' : ''}`}
                onClick={() => setLang(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="code-editor-shell">
            <pre ref={lnRef} className="line-numbers" aria-hidden="true">
              {Array.from({ length: lineCount }, (_, i) => i + 1).join('\n')}
            </pre>
            <textarea
              ref={taRef}
              className="code-textarea"
              spellCheck={false}
              value={activeText}
              onChange={(e) => updateBuffer(e.target.value)}
              onScroll={() => {
                if (lnRef.current && taRef.current) lnRef.current.scrollTop = taRef.current.scrollTop;
              }}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  runPreview(buffers);
                }
              }}
            />
          </div>
        </div>

        <div className="dom-preview-pane">
          <div className="console-header"><span>{t('domPreviewLabel')}</span></div>
          <iframe ref={iframeRef} className="dom-preview-iframe" sandbox="allow-scripts" title="DOM Live Preview" srcDoc={srcdoc} />
          <div className="dom-mini-console">
            <div className="console-header">
              <span>{t('domPreviewConsole')}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLogs([])}>
                <Trash2 size={13} />
              </button>
            </div>
            <div className="console-output">
              {logs.length === 0 ? (
                <div className="console-placeholder">{t('domPreviewEmpty')}</div>
              ) : (
                logs.map((l, i) => (
                  <div key={i} className={`console-line ${l.level}`}>{l.text}</div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
