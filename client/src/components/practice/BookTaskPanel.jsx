import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { useRichContentEnhancer } from '../reader/StepReader.jsx';
import { useT } from '../../config/i18n.js';

export function BookTaskPanel({
  course,
  lesson,
  viewModel,
  completedIds,
  onToggleSolved,
  onSelectTask,
}) {
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const promptRef = useRef(null);
  const fullRef = useRef(null);

  const tasks = viewModel?.exerciseTasks || [];
  const task = tasks[idx];

  useRichContentEnhancer(promptRef, `book-task:${course?.id}:${lesson?.id}:${idx}`);
  useRichContentEnhancer(fullRef, `book-all:${course?.id}:${lesson?.id}:${showAll}`);

  useEffect(() => {
    setIdx(0);
    setShowAll(false);
  }, [course?.id, lesson?.id]);

  if (tasks.length === 0) {
    return (
      <div className="empty-state-card">
        <h3>{t('bookNoExercisesTitle')}</h3>
        <p>{t('bookNoExercisesSub')}</p>
      </div>
    );
  }

  const solvedSet = new Set(completedIds || []);
  const isSolved = task ? solvedSet.has(task.id) : false;

  const goIdx = (nextIdx) => {
    if (nextIdx < 0 || nextIdx >= tasks.length) return;
    setIdx(nextIdx);
    onSelectTask?.(tasks[nextIdx], nextIdx);
  };

  return (
    <div>
      <div className="subview-bar">
        <div className="step-controls-left">
          {!showAll && (
            <>
              <span className="group-badge">{task.level}</span>
              <select className="step-select" value={idx} onChange={(e) => goIdx(Number(e.target.value))}>
                {tasks.map((taskItem, i) => (
                  <option key={taskItem.id} value={i}>
                    {solvedSet.has(taskItem.id) ? '✓ ' : ''}{i + 1}. {taskItem.level}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="view-mode-switch">
          <button type="button" className={`mode-btn${!showAll ? ' active' : ''}`} onClick={() => setShowAll(false)}>
            {t('bookViewSingle')}
          </button>
          <button type="button" className={`mode-btn${showAll ? ' active' : ''}`} onClick={() => setShowAll(true)}>
            {t('bookViewAll', { count: tasks.length })}
          </button>
        </div>
      </div>

      {!showAll && task ? (
        <div className="step-card-wrap">
          <div className="step-heading-row exercise-header-row">
            <div>
              <span className="step-counter-pill">
                {t('bookTaskCounter', { index: idx + 1, total: tasks.length })}
              </span>
              <h2 className="step-title">{task.level} — {task.title}</h2>
            </div>
            <button
              type="button"
              className={`btn btn-outline btn-sm${isSolved ? ' completed' : ''}`}
              onClick={() => onToggleSolved?.(task.id)}
            >
              {isSolved ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              <span>{isSolved ? t('completedBadge') : t('markDone')}</span>
            </button>
          </div>

          <div ref={promptRef} className="markdown-body" dangerouslySetInnerHTML={{ __html: task.promptHtml }} />

          <div className="step-footer-nav">
            <button type="button" className="btn btn-outline" disabled={idx === 0} onClick={() => goIdx(idx - 1)}>
              {t('prevStep')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={idx >= tasks.length - 1}
              onClick={() => goIdx(idx + 1)}
            >
              {t('nextStep')}
            </button>
          </div>
        </div>
      ) : (
        <div className="step-card-wrap">
          <article ref={fullRef} className="markdown-body" dangerouslySetInnerHTML={{ __html: viewModel.exercisesHtml }} />
        </div>
      )}
    </div>
  );
}
