import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useRichContentEnhancer } from './StepReader.jsx';
import { useT } from '../../config/i18n.js';

export function FullPageReader({ course, lesson, viewModel, onChangeViewMode }) {
  const { uiLang, t } = useT();
  const articleRef = useRef(null);
  useRichContentEnhancer(articleRef, `full:${course.id}:${lesson.id}`);

  const lessons = course.lessons || [];
  const curIdx = lessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = curIdx > 0 ? lessons[curIdx - 1] : null;
  const nextLesson = curIdx >= 0 && curIdx < lessons.length - 1 ? lessons[curIdx + 1] : null;

  return (
    <div>
      <div className="subview-bar">
        <span className="group-badge">{t('viewFull')}</span>
        <div className="view-mode-switch" role="group" aria-label={t('studyModesAria')}>
          <button type="button" className="mode-btn" onClick={() => onChangeViewMode('step')}>
            {t('viewStep')}
          </button>
          <button type="button" className="mode-btn active" onClick={() => onChangeViewMode('full')}>
            {t('viewFull')}
          </button>
        </div>
      </div>

      <div className="reading-layout">
        <article
          ref={articleRef}
          className="markdown-body"
          dangerouslySetInnerHTML={{ __html: viewModel.theoryHtml }}
        />

        {(viewModel.toc || []).length > 0 && (
          <aside className="toc-panel" aria-label={t('onThisPage')}>
            <div className="toc-header">{t('onThisPage')}</div>
            <nav>
              {viewModel.toc.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`toc-link level-${item.level}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  {item.text}
                </a>
              ))}
            </nav>
          </aside>
        )}
      </div>

      <footer className="lesson-pager">
        {prevLesson && (
          <Link to={`/courses/${course.id}/lessons/${prevLesson.id}`} className="pager-btn prev">
            <span className="pager-dir">{t('prevStep')}</span>
            <span className="pager-title">
              {String(prevLesson.order).padStart(2, '0')}. {uiLang === 'vi' && prevLesson.titleVi ? prevLesson.titleVi : prevLesson.title}
            </span>
          </Link>
        )}
        {nextLesson && (
          <Link to={`/courses/${course.id}/lessons/${nextLesson.id}`} className="pager-btn next">
            <span className="pager-dir">{t('nextLesson')}</span>
            <span className="pager-title">
              {String(nextLesson.order).padStart(2, '0')}. {uiLang === 'vi' && nextLesson.titleVi ? nextLesson.titleVi : nextLesson.title}
            </span>
          </Link>
        )}
      </footer>
    </div>
  );
}
