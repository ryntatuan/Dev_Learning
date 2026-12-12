import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, Check, ChevronDown, ChevronRight, Home, X } from 'lucide-react';
import { useT } from '../../config/i18n.js';

export function Sidebar({
  registry,
  course,
  activeLessonId,
  completedLessons,
  mobileOpen,
  onCloseMobile,
}) {
  const { uiLang, t } = useT();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [collapsedTracks, setCollapsedTracks] = useState(() => new Set());

  const publishedCourses = (registry || []).filter((c) => c.status === 'published');
  const completedSet = new Set(completedLessons || []);
  const query = search.trim().toLowerCase();

  const toggleTrack = (trackId) => {
    setCollapsedTracks((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) next.delete(trackId);
      else next.add(trackId);
      return next;
    });
  };

  return (
    <>
      {mobileOpen && <div className="sidebar-backdrop" onClick={onCloseMobile} />}
      <aside className={`sidebar${mobileOpen ? ' open' : ''}`} aria-label={t('navCatalog')}>
        <div className="sidebar-header">
          <Link to="/" className="brand-link" onClick={onCloseMobile}>
            <span className="brand-badge">DH</span>
            <div>
              <div className="brand-title">{t('brandName')}</div>
              <div className="brand-sub">{t('brandTagline')}</div>
            </div>
          </Link>
          <button type="button" className="icon-btn mobile-only" aria-label={t('toggleSidebarAria')} onClick={onCloseMobile}>
            <X size={16} />
          </button>
        </div>

        <div className="course-switcher-box">
          <select
            className="course-select"
            aria-label={t('navCatalog')}
            value={course?.id || ''}
            onChange={(e) => {
              const nextId = e.target.value;
              if (nextId) {
                navigate(`/courses/${nextId}`);
                onCloseMobile();
              }
            }}
          >
            {publishedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle || c.title}
              </option>
            ))}
          </select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
            <Link to="/" className="hub-home-btn" onClick={onCloseMobile}>
              <Home size={14} /> <span>{t('backToHub')}</span>
            </Link>
            {course?.hasCapstone && (
              <Link to={`/courses/${course.id}/capstone`} className="hub-home-btn" onClick={onCloseMobile}>
                <Award size={14} /> <span>{t('capstoneButton')}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="sidebar-search">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchLessonsPlaceholder')}
            aria-label={t('searchLessonsPlaceholder')}
          />
        </div>

        <nav className="sidebar-nav">
          {(course?.tracks || []).map((track) => {
            const lessons = (course.lessons || []).filter((l) => {
              if (l.trackId !== track.id) return false;
              if (!query) return true;
              const kw = Array.isArray(l.tags) ? l.tags.join(' ') : Array.isArray(l.keywords) ? l.keywords.join(' ') : String(l.keywords || '');
              return (
                l.title.toLowerCase().includes(query) ||
                (l.titleVi || '').toLowerCase().includes(query) ||
                l.id.toLowerCase().includes(query) ||
                kw.toLowerCase().includes(query)
              );
            });

            if (lessons.length === 0) return null;
            const isCollapsed = collapsedTracks.has(track.id) && !query;

            return (
              <div key={track.id} className="track-group">
                <button type="button" className="track-toggle" onClick={() => toggleTrack(track.id)}>
                  <span>{track.title}</span>
                  {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                </button>

                {!isCollapsed && (
                  <div className="track-items">
                    {lessons.map((lesson) => {
                      const isDone = completedSet.has(lesson.id);
                      const isActive = lesson.id === activeLessonId;
                      const displayTitle = uiLang === 'vi' && lesson.titleVi ? lesson.titleVi : lesson.title;
                      return (
                        <Link
                          key={lesson.id}
                          to={`/courses/${course.id}/lessons/${lesson.id}`}
                          className={`lesson-item${isActive ? ' active' : ''}`}
                          onClick={onCloseMobile}
                        >
                          <span className={`lesson-status-dot${isDone ? ' done' : isActive ? ' active' : ''}`}>
                            {isDone ? <Check size={14} /> : isActive ? <span className="status-dot-solid" /> : <span className="status-ring" />}
                          </span>
                          <span className="lesson-order">{String(lesson.order).padStart(2, '0')}</span>
                          <span className="lesson-name">{displayTitle}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <span>{t('completedSummary', { done: completedSet.size, total: course?.lessons?.length || 0 })}</span>
        </div>
      </aside>
    </>
  );
}
