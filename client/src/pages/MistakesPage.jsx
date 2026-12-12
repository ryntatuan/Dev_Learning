import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Brain, CheckCircle2, XCircle } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { rpcAwardLearningEvent } from '../services/rpcService.js';
import { syncMistakeReviewToCloud } from '../services/syncService.js';
import { getTodayVnIso } from '../utils/backupBridge.js';

export function MistakesPage() {
  const user = useAuthStore((s) => s.user);
  const mistakes = useLearningStore((s) => s.mistakes);
  const reviewMistakeLocal = useLearningStore((s) => s.reviewMistakeLocal);
  const awardLocalEvent = useLearningStore((s) => s.awardLocalEvent);

  const [chosenMap, setChosenMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});

  const today = getTodayVnIso();
  const dueList = (mistakes || []).filter(
    (m) => !m.mastered && (!m.next_review_date || m.next_review_date <= today)
  );
  const upcomingCount = (mistakes || []).filter((m) => !m.mastered && m.next_review_date > today).length;
  const masteredCount = (mistakes || []).filter((m) => m.mastered).length;

  const handleCheck = async (m) => {
    const chosen = chosenMap[m.id];
    if (!chosen) return;
    const isCorrect = chosen === m.correct_option_id;
    setCheckedMap((prev) => ({ ...prev, [m.id]: isCorrect }));
    reviewMistakeLocal(m.id, isCorrect);

    const updated = useLearningStore.getState().mistakes.find((x) => x.id === m.id);
    if (isCorrect) {
      awardLocalEvent('mistake_review', `${m.question_id}:${today}`);
      if (user) {
        try {
          await rpcAwardLearningEvent('mistake_review', m.course_id, `${m.question_id}:${today}`);
        } catch {}
      }
    }
    if (user && updated) {
      try {
        await syncMistakeReviewToCloud(user.id, updated);
      } catch {}
    }
  };

  return (
    <div className="hub-page">
      <header className="hub-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={14} /> Hub
          </Link>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Brain size={16} /> Sổ tay Lỗi sai (Spaced Repetition)
          </strong>
        </div>
      </header>

      <main className="hub-main" style={{ maxWidth: 820 }}>
        <div className="hub-kpis">
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Đến hạn ôn hôm nay</div>
            <div className="hub-kpi-value" style={{ color: 'var(--warning)' }}>{dueList.length}</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Đang chờ chu kỳ</div>
            <div className="hub-kpi-value">{upcomingCount}</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">Đã thành thạo</div>
            <div className="hub-kpi-value" style={{ color: 'var(--success)' }}>{masteredCount}</div>
          </div>
        </div>

        {dueList.length === 0 ? (
          <div className="empty-state-card">
            <h3>Tuyệt vời! Không có câu hỏi nào đến hạn ôn hôm nay.</h3>
            <p>Khi làm sai câu nào trong Quick Quiz, câu đó sẽ tự xuất hiện tại đây theo lịch 1 → 3 → 7 → 14 ngày.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {dueList.map((m) => {
              const snap = m.question_snapshot || {};
              const isChecked = checkedMap[m.id] !== undefined;
              const isRight = checkedMap[m.id] === true;

              return (
                <div key={m.id} className="quiz-question-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="track-pill">{m.course_id} • {m.lesson_id}</span>
                    <span className="badge-muted">Stage {m.stage}/5 • Sai {m.fail_count} lần</span>
                  </div>

                  <div className="quiz-q-title">{snap.question_vi || snap.question}</div>

                  <div className="quiz-options">
                    {(snap.options || []).map((opt) => {
                      const chosen = chosenMap[m.id] === opt.id;
                      let cls = 'quiz-option-btn';
                      if (!isChecked && chosen) cls += ' selected';
                      if (isChecked) {
                        if (opt.id === m.correct_option_id) cls += ' correct';
                        else if (chosen) cls += ' wrong';
                      }
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isChecked}
                          className={cls}
                          onClick={() => setChosenMap((p) => ({ ...p, [m.id]: opt.id }))}
                        >
                          <span className="opt-letter">{opt.id.toUpperCase()}</span>
                          <span>{opt.text_vi || opt.text}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ marginTop: 12 }}>
                    {!isChecked ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!chosenMap[m.id]}
                        onClick={() => handleCheck(m)}
                      >
                        Kiểm tra đáp án (+15 XP)
                      </button>
                    ) : (
                      <div className={`quiz-explanation ${isRight ? 'ok' : 'err'}`}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {isRight ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                          <strong>
                            {isRight
                              ? 'Đúng rồi! Đã nâng cấp chu kỳ ôn tập.'
                              : 'Chưa đúng — hẹn ôn lại vào ngày mai.'}
                          </strong>
                        </div>
                        <div style={{ marginTop: 4 }}>{snap.explanation_vi || snap.explanation}</div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
