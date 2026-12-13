import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { highlightCodeHtml } from '../../engines/contentEngine.js';
import { MermaidBlock } from './MermaidBlock.jsx';
import { useT } from '../../config/i18n.js';

export function useRichContentEnhancer(containerRef, htmlKey, { runnable = false, onTryIt } = {}) {
  const navigate = useNavigate();

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    root.querySelectorAll('pre').forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block-card')) return;
      const codeEl = pre.querySelector('code');
      if (!codeEl) return;

      const rawCode = codeEl.textContent || '';
      const langMatch = (codeEl.className || '').match(/language-([\w-]+)/);
      const lang = (langMatch ? langMatch[1] : 'text').toLowerCase();
      codeEl.innerHTML = highlightCodeHtml(rawCode, lang);

      const card = document.createElement('div');
      card.className = 'code-block-card';

      const header = document.createElement('div');
      header.className = 'code-block-header';

      const badge = document.createElement('span');
      badge.className = 'code-lang-badge';
      badge.textContent = lang === 'js' ? 'javascript' : lang;

      const actions = document.createElement('div');
      actions.className = 'code-block-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'btn-copy';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(rawCode);
          copyBtn.textContent = 'Copied!';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        } catch {
          copyBtn.textContent = 'Failed';
        }
      });
      actions.appendChild(copyBtn);

      const canTry = runnable && ['js', 'javascript', 'python', 'py', 'go'].includes(lang);
      if (canTry && onTryIt) {
        const tryBtn = document.createElement('button');
        tryBtn.type = 'button';
        tryBtn.className = 'btn-try-it';
        tryBtn.textContent = '▶ Try it';
        tryBtn.addEventListener('click', () => onTryIt(rawCode));
        actions.appendChild(tryBtn);
      }

      header.appendChild(badge);
      header.appendChild(actions);
      pre.parentNode.insertBefore(card, pre);
      card.appendChild(header);
      card.appendChild(pre);
    });

    root.querySelectorAll('img').forEach((img) => {
      const src = img.getAttribute('src') || '';
      if (!/\.svg(\?|$)/i.test(src)) return;
      if (img.closest('.diagram-figure')) return;

      const figure = document.createElement('figure');
      figure.className = 'diagram-figure';

      const scroller = document.createElement('div');
      scroller.className = 'diagram-scroll';

      const altText = (img.getAttribute('alt') || '').trim();
      const parent = img.parentElement;
      const isSoleInParagraph =
        parent &&
        parent.tagName === 'P' &&
        parent.childNodes.length === 1;

      if (isSoleInParagraph) {
        parent.parentNode.insertBefore(figure, parent);
        scroller.appendChild(img);
        figure.appendChild(scroller);
        parent.remove();
      } else {
        img.parentNode.insertBefore(figure, img);
        scroller.appendChild(img);
        figure.appendChild(scroller);
      }

      if (altText) {
        const caption = document.createElement('figcaption');
        caption.className = 'diagram-caption';
        const label = document.createElement('span');
        label.textContent = altText;
        const badge = document.createElement('span');
        badge.className = 'diagram-badge';
        badge.textContent = 'SVG DIAGRAM';
        caption.appendChild(label);
        caption.appendChild(badge);
        figure.appendChild(caption);
      }
    });

    root.querySelectorAll('.substep-accordion').forEach((acc) => {
      const btn = acc.querySelector('.accordion-toggle-all');
      const items = Array.from(acc.querySelectorAll('details.substep-item'));
      if (!btn || items.length === 0) return;
      btn.onclick = () => {
        const allOpen = items.every((d) => d.open);
        items.forEach((d) => { d.open = !allOpen; });
        btn.textContent = allOpen ? 'Expand all' : 'Collapse all';
      };
    });

    const onLinkClick = (e) => {
      const anchor = e.target.closest('a[data-spa-link="true"]');
      if (anchor) {
        e.preventDefault();
        navigate(anchor.getAttribute('href'));
      }
    };
    root.addEventListener('click', onLinkClick);
    return () => root.removeEventListener('click', onLinkClick);
  }, [containerRef, htmlKey, navigate, runnable, onTryIt]);
}

export function StepReader({
  course,
  lesson,
  viewModel,
  currentStepIdx,
  visitedStepIds,
  bookmarks,
  viewMode,
  preferredLang = 'en',
  onChangePreferredLang,
  onChangeViewMode,
  onSelectStepIdx,
  onToggleBookmark,
  onTryIt,
  onGoNextLesson,
}) {
  const { t } = useT();
  const articleEnRef = useRef(null);
  const articleViRef = useRef(null);
  const steps = viewModel?.theorySteps || [];
  const step = steps[currentStepIdx] || steps[0];

  const isRunnable = course?.runnerType && course.runnerType !== 'none';
  useRichContentEnhancer(articleEnRef, `${course.id}:${lesson.id}:${step?.stepId}:en:${preferredLang}`, {
    runnable: isRunnable,
    onTryIt,
  });
  useRichContentEnhancer(articleViRef, `${course.id}:${lesson.id}:${step?.stepId}:vi:${preferredLang}`, {
    runnable: false,
  });

  if (!step) return null;

  const visitedSet = new Set(visitedStepIds || []);
  const isBookmarked = (bookmarks || []).some(
    (b) => b.lessonId === lesson.id && b.stepId === step.stepId
  );
  const hasVi = Boolean(step.htmlVi);
  const showEn = !hasVi || preferredLang === 'en' || preferredLang === 'bilingual';
  const showVi = hasVi && (preferredLang === 'vi' || preferredLang === 'bilingual');

  return (
    <div>
      <div className="subview-bar">
        <div className="step-controls-left">
          <span className="group-badge">{step.group || lesson.title}</span>
          <select
            className="step-select"
            aria-label={t('selectStepAria')}
            value={currentStepIdx}
            onChange={(e) => onSelectStepIdx(Number(e.target.value))}
          >
            {steps.map((s, idx) => (
              <option key={s.stepId} value={idx}>
                {visitedSet.has(s.stepId) ? '✓ ' : ''}{idx + 1}. {showVi && s.titleVi ? s.titleVi : s.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-outline btn-sm${isBookmarked ? ' completed' : ''}`}
            onClick={() =>
              onToggleBookmark({
                lessonId: lesson.id,
                stepId: step.stepId,
                label: `${lesson.title} — ${step.title}`,
              })
            }
          >
            <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? t('bookmarked') : t('bookmark')}</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {course.contentLang === 'bilingual' && (
            <div className="view-mode-switch" role="group" aria-label={t('switchLangAria')}>
              {[
                { id: 'en', label: 'EN' },
                { id: 'vi', label: 'VI' },
                { id: 'bilingual', label: t('langBilingual') },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`mode-btn${preferredLang === opt.id ? ' active' : ''}`}
                  onClick={() => onChangePreferredLang?.(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="view-mode-switch" role="group" aria-label={t('studyModesAria')}>
            <button
              type="button"
              className={`mode-btn${viewMode === 'step' ? ' active' : ''}`}
              onClick={() => onChangeViewMode('step')}
            >
              {t('viewStep')}
            </button>
            <button
              type="button"
              className={`mode-btn${viewMode === 'full' ? ' active' : ''}`}
              onClick={() => onChangeViewMode('full')}
            >
              {t('viewFull')}
            </button>
          </div>
        </div>
      </div>

      <div className="segmented-progress" aria-label="Step progress">
        {steps.map((s, idx) => (
          <button
            key={s.stepId}
            type="button"
            title={`${t('stepCounter', { cur: idx + 1, total: steps.length })}: ${s.title}`}
            className={`seg-dot${visitedSet.has(s.stepId) ? ' visited' : ''}${idx === currentStepIdx ? ' active' : ''}`}
            onClick={() => onSelectStepIdx(idx)}
          />
        ))}
      </div>

      <div className="step-card-wrap">
        {step.bannerHtml && (
          <div className="step-banner" dangerouslySetInnerHTML={{ __html: step.bannerHtml }} />
        )}

        <div className="step-heading-row">
          <span className="step-counter-pill">
            {t('stepCounter', { cur: currentStepIdx + 1, total: steps.length })}
          </span>
          <h2 className="step-title">{showVi && step.titleVi ? step.titleVi : step.title}</h2>
          {preferredLang === 'bilingual' && step.titleVi && step.title !== step.titleVi && (
            <div className="badge-muted">{step.title}</div>
          )}
        </div>

        {currentStepIdx === 0 && viewModel.mermaidDiagram && (
          <MermaidBlock code={viewModel.mermaidDiagram} />
        )}

        {showVi && (
          <article
            ref={articleViRef}
            className="markdown-body"
            dangerouslySetInnerHTML={{ __html: step.htmlVi }}
          />
        )}

        {showEn && (
          <article
            ref={articleEnRef}
            className="markdown-body"
            style={showVi ? { marginTop: 18, paddingTop: 14, borderTop: '1px dashed var(--border-color)' } : undefined}
            dangerouslySetInnerHTML={{
              __html: step.html || '<p>Continue to the next step.</p>',
            }}
          />
        )}

        <div className="step-footer-nav">
          <button
            type="button"
            className="btn btn-outline"
            disabled={currentStepIdx === 0}
            onClick={() => onSelectStepIdx(currentStepIdx - 1)}
          >
            {t('prevStep')}
          </button>

          {currentStepIdx < steps.length - 1 ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onSelectStepIdx(currentStepIdx + 1)}
            >
              {t('nextStep')}
            </button>
          ) : (
            <button type="button" className="btn btn-success" onClick={onGoNextLesson}>
              {t('finishLesson')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
