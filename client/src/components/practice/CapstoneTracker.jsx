import { Link } from 'react-router-dom';
import { CAPSTONE_STAGES } from '../../config/gamificationRules.js';
import { useT } from '../../config/i18n.js';

export function CapstoneTracker({ courseId, milestones = {}, onToggleMilestone }) {
  const { uiLang, t } = useT();
  const allTasks = CAPSTONE_STAGES.flatMap((s) => s.tasks);
  const doneCount = allTasks.filter((task) => milestones[task.id]).length;
  const pct = allTasks.length > 0 ? Math.round((doneCount / allTasks.length) * 100) : 0;

  return (
    <div className="capstone-container">
      <div className="capstone-hero">
        <div>
          <span className="step-counter-pill">{t('capstoneTitle')}</span>
          <h2 className="step-title">World Explorer &amp; Quiz Hub</h2>
          <p className="quiz-sub">{t('capstoneSub')}</p>
        </div>
        <div className="capstone-progress-box">
          <div className="capstone-pct">
            {t('capstoneProgress', { done: doneCount, total: allTasks.length, pct })}
          </div>
          <div className="progress-bar-track" style={{ width: 180 }}>
            <div className="progress-bar-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="capstone-grid">
        {CAPSTONE_STAGES.map((stage) => {
          const stageDone = stage.tasks.filter((task) => milestones[task.id]).length;
          return (
            <div key={stage.id} className="capstone-card">
              <div className="capstone-card-head">
                <div>
                  <span className="track-pill">{stage.days}</span>
                  <h3>{stage.title}</h3>
                </div>
                <span className="badge-muted">
                  {stageDone}/{stage.tasks.length}
                </span>
              </div>

              <p className="capstone-desc">
                {uiLang === 'vi' && stage.summaryVi ? stage.summaryVi : stage.summary}
              </p>

              <div className="capstone-checklist">
                {stage.tasks.map((task) => {
                  const checked = Boolean(milestones[task.id]);
                  return (
                    <label key={task.id} className={`capstone-item${checked ? ' done' : ''}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => onToggleMilestone?.(task.id, e.target.checked)}
                      />
                      <span>{uiLang === 'vi' && task.labelVi ? task.labelVi : task.label}</span>
                    </label>
                  );
                })}
              </div>

              <div className="capstone-card-foot">
                <Link
                  to={`/courses/${courseId}/lessons/${stage.jumpLessonId}`}
                  className="btn btn-outline btn-sm"
                >
                  {t('capstoneJump')}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
