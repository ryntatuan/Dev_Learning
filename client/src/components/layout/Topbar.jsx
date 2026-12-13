import {
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  HelpCircle,
  Moon,
  NotebookPen,
  PanelLeft,
  Play,
  Sun,
} from 'lucide-react';
import { XpLevelPill } from '../gamification/XpLevelPill.jsx';
import { LanguageSwitcher } from '../common/LanguageSwitcher.jsx';
import { BrandLogo } from '../common/BrandLogo.jsx';
import { useT } from '../../config/i18n.js';

export function Topbar({
  course,
  lesson,
  activeTab,
  onSwitchTab,
  completedCount,
  totalCount,
  isCompleted,
  onToggleComplete,
  onOpenNotes,
  onTogglePlayground,
  showPlaygroundBtn,
  stats,
  theme,
  onToggleTheme,
  onToggleSidebar,
}) {
  const { uiLang, t } = useT();
  const track = course?.tracks?.find((tItem) => tItem.id === lesson?.trackId);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const showExercisesTab = course?.runnerType !== 'none';
  const lessonTitle = lesson
    ? (uiLang === 'vi' && lesson.titleVi ? lesson.titleVi : lesson.title)
    : course?.title;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn"
          aria-label={t('toggleSidebarAria')}
          onClick={onToggleSidebar}
        >
          <PanelLeft size={16} />
        </button>
        <BrandLogo compact />
        <span className="brand-divider" aria-hidden="true">/</span>
        {track && <span className="track-pill">{track.title.split(':')[0]}</span>}
        <h1 className="topbar-title">
          {lesson ? `${String(lesson.order).padStart(2, '0')}. ${lessonTitle}` : course?.title}
        </h1>
      </div>

      <div className="topbar-tabs" role="tablist" aria-label={t('studyModesAria')}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'theory'}
          className={`tab-btn${activeTab === 'theory' ? ' active' : ''}`}
          onClick={() => onSwitchTab('theory')}
        >
          <BookOpen size={15} />
          <span>{t('tabTheory')}</span>
        </button>

        {showExercisesTab && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exercises'}
            className={`tab-btn${activeTab === 'exercises' ? ' active' : ''}`}
            onClick={() => onSwitchTab('exercises')}
          >
            <Code2 size={15} />
            <span>{t('tabExercises')}</span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'quiz'}
          className={`tab-btn${activeTab === 'quiz' ? ' active' : ''}`}
          onClick={() => onSwitchTab('quiz')}
        >
          <HelpCircle size={15} />
          <span>{t('tabQuiz')}</span>
        </button>
      </div>

      <div className="topbar-actions">
        <XpLevelPill stats={stats} />

        <div className="progress-widget" title={t('courseProgressTitle', { pct })}>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
          <span className="progress-text">{pct}%</span>
        </div>

        <button
          type="button"
          className={`btn btn-outline btn-sm${isCompleted ? ' completed' : ''}`}
          onClick={onToggleComplete}
        >
          {isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
          <span>{isCompleted ? t('completedBadge') : t('markDone')}</span>
        </button>

        <button type="button" className="btn btn-outline btn-sm" onClick={onOpenNotes} title={t('notesTitle')}>
          <NotebookPen size={14} />
          <span>{t('notesShort')}</span>
        </button>

        {showPlaygroundBtn && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onTogglePlayground} title={t('playgroundTitle')}>
            <Play size={14} />
            <span>{t('playgroundShort')}</span>
          </button>
        )}

        <LanguageSwitcher allowBilingual={course?.contentLang === 'bilingual'} />

        <button
          type="button"
          className="icon-btn"
          aria-label={t('toggleThemeAria')}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
