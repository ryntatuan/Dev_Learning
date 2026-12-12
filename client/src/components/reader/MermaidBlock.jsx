import { useEffect, useId, useState } from 'react';
import DOMPurify from 'dompurify';
import { useT } from '../../config/i18n.js';

/**
 * Dynamically loads Mermaid from CDN only when a lesson contains a diagram,
 * falling back cleanly to readable source code when offline.
 */
export function MermaidBlock({ code }) {
  const { t } = useT();
  const rawId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    setSvg('');
    setFailed(false);

    (async () => {
      try {
        const mod = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs');
        const mermaid = mod.default;
        const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'default' : 'dark';
        mermaid.initialize({ startOnLoad: false, theme, securityLevel: 'strict' });
        const { svg: rendered } = await mermaid.render(`mmd_${rawId}`, code);
        const safeSvg = DOMPurify.sanitize(rendered, { USE_PROFILES: { svg: true } });
        if (!cancelled) setSvg(safeSvg);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, rawId]);

  if (!code) return null;

  return (
    <div className="mermaid-card">
      <div className="code-block-header">
        <span className="code-lang-badge">{t('mermaidTitle')}</span>
      </div>
      {svg ? (
        <div className="mermaid-svg-wrap" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : failed ? (
        <pre style={{ margin: 0, padding: 14, overflowX: 'auto' }}>{code}</pre>
      ) : (
        <div className="badge-muted" style={{ padding: 14 }}>{t('mermaidHint')}...</div>
      )}
    </div>
  );
}
