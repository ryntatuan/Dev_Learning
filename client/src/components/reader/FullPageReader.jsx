import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useRichContentEnhancer } from './StepReader.jsx';

export function FullPageReader({ course, lesson, viewModel, onChangeViewMode }) {
  const articleRef = useRef(null);
  useRichContentEnhancer(articleRef, `full:${course.id}:${lesson.id}`);

  const lessons = course.lessons || [];
  const curIdx = lessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = curIdx > 0 ? lessons[curIdx - 1] : null;
  const nextLesson = curIdx >= 0 && curIdx < lessons.length - 1 ? lessons[curIdx + 1] : null;

  return (
    <div>
      <div className="subview-bar">
        <span className="group-badge">Chế độ tra cứu toàn bài</span>
        <div className="view-mode-switch" role="group" aria-label="Chế độ đọc">
          <button type="button" className="mode-btn" onClick={() => onChangeViewMode('step')}>
            Step Mode
          </button>
          <button type="button" className="mode-btn active" onClick={() => onChangeViewMode('full')}>
            Full Page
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
          <aside className="toc-panel" aria-label="Mục lục trang">
            <div className="toc-header">Trong bài này</div>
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
            <span className="pager-dir">← Bài trước</span>
            <span className="pager-title">
              {String(prevLesson.order).padStart(2, '0')}. {prevLesson.title}
            </span>
          </Link>
        )}
        {nextLesson && (
          <Link to={`/courses/${course.id}/lessons/${nextLesson.id}`} className="pager-btn next">
            <span className="pager-dir">Bài tiếp →</span>
            <span className="pager-title">
              {String(nextLesson.order).padStart(2, '0')}. {nextLesson.title}
            </span>
          </Link>
        )}
      </footer>
    </div>
  );
}
