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
  const track = course?.tracks?.find((t) => t.id === lesson?.trackId);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const showExercisesTab = course?.runnerType !== 'none';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn"
          aria-label="Thu gọn hoặc mở rộng menu"
          onClick={onToggleSidebar}
        >
          <PanelLeft size={16} />
        </button>
        {track && <span className="track-pill">{track.title.split(':')[0]}</span>}
        <h1 className="topbar-title">
          {lesson ? `${String(lesson.order).padStart(2, '0')}. ${lesson.title}` : course?.title}
        </h1>
      </div>

      <div className="topbar-tabs" role="tablist" aria-label="Chế độ học">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'theory'}
          className={`tab-btn${activeTab === 'theory' ? ' active' : ''}`}
          onClick={() => onSwitchTab('theory')}
        >
          <BookOpen size={15} />
          <span>Lý thuyết</span>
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
            <span>Bài tập</span>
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
          <span>Quiz</span>
        </button>
      </div>

      <div className="topbar-actions">
        <XpLevelPill stats={stats} />

        <div className="progress-widget" title={`Tiến độ khóa học: ${pct}%`}>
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
          <span>{isCompleted ? 'Đã xong' : 'Hoàn thành'}</span>
        </button>

        <button type="button" className="btn btn-outline btn-sm" onClick={onOpenNotes}>
          <NotebookPen size={14} />
          <span>Notes</span>
        </button>

        {showPlaygroundBtn && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onTogglePlayground}>
            <Play size={14} />
            <span>Playground</span>
          </button>
        )}

        <button
          type="button"
          className="icon-btn"
          aria-label="Đổi giao diện sáng tối"
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </header>
  );
}
