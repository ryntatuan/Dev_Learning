import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

export function QuizView({
  course,
  lesson,
  questions,
  savedScore,
  preferredLang = 'vi',
  onSubmitQuiz,
}) {
  const [selected, setSelected] = useState({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSelected({});
    setSubmitted(false);
  }, [course?.id, lesson?.id]);

  if (!questions || questions.length === 0) {
    return (
      <div className="empty-state-card">
        <h3>Chưa có câu hỏi Quiz cho bài này</h3>
        <p>Hãy tiếp tục đọc lý thuyết hoặc chuyển sang bài tiếp theo.</p>
      </div>
    );
  }

  const showVi = preferredLang === 'vi' || preferredLang === 'bilingual';
  const showEn = preferredLang === 'en' || preferredLang === 'bilingual';

  const answeredCount = questions.filter((q) => Boolean(selected[q.id])).length;
  const correctCount = questions.reduce(
    (acc, q) => acc + (selected[q.id] === q.correctOptionId ? 1 : 0),
    0
  );

  const handleSubmit = () => {
    const wrongList = questions
      .filter((q) => selected[q.id] !== q.correctOptionId)
      .map((q) => ({
        question_id: q.id,
        correct_option_id: q.correctOptionId,
        wrong_option_id: selected[q.id] || '',
        question_snapshot: {
          question: q.question,
          question_vi: q.question_vi || null,
          options: q.options,
          explanation: q.explanation,
          explanation_vi: q.explanation_vi || null,
        },
      }));

    setSubmitted(true);
    onSubmitQuiz?.({
      correct: correctCount,
      total: questions.length,
      wrongList,
    });
  };

  return (
    <div className="quiz-container">
      <div className="quiz-header-card">
        <div>
          <span className="step-counter-pill">
            Quick Quiz • {String(lesson.order).padStart(2, '0')}
          </span>
          <h2 className="step-title">{lesson.title} — Kiểm tra nhanh</h2>
          <p className="quiz-sub">
            Trả lời đúng ≥ 80% để nhận thưởng XP. Câu sai sẽ được lưu vào Sổ tay Lỗi sai (Spaced Repetition).
          </p>
        </div>
        <div className="quiz-best-badge">
          {savedScore ? (
            <>
              Điểm cao nhất: <strong>{savedScore.bestScore}/{savedScore.total}</strong>
            </>
          ) : (
            'Chưa làm lần nào'
          )}
        </div>
      </div>

      {questions.map((q, qIdx) => {
        const chosenId = selected[q.id];
        const isRight = chosenId === q.correctOptionId;
        const primaryQ = showVi && q.question_vi ? q.question_vi : q.question;
        const secondaryQ = showEn && showVi && q.question_vi && q.question !== q.question_vi ? q.question : null;

        return (
          <div key={q.id} className="quiz-question-card">
            <div className="quiz-q-title">
              <span className="quiz-q-num">Q{qIdx + 1}.</span> {primaryQ}
              {secondaryQ && <div className="quiz-sub" style={{ fontWeight: 400 }}>{secondaryQ}</div>}
            </div>

            <div className="quiz-options">
              {q.options.map((opt) => {
                const isChosen = chosenId === opt.id;
                const isCorrect = opt.id === q.correctOptionId;
                let cls = 'quiz-option-btn';
                if (!submitted && isChosen) cls += ' selected';
                if (submitted) {
                  if (isCorrect) cls += ' correct';
                  else if (isChosen && !isCorrect) cls += ' wrong';
                }

                const optText = showVi && opt.text_vi ? opt.text_vi : opt.text;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={submitted}
                    className={cls}
                    onClick={() => setSelected((prev) => ({ ...prev, [q.id]: opt.id }))}
                  >
                    <span className="opt-letter">{opt.id.toUpperCase()}</span>
                    <span>{optText}</span>
                  </button>
                );
              })}
            </div>

            {submitted && (
              <div className={`quiz-explanation ${isRight ? 'ok' : 'err'}`}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {isRight ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                  <strong>{isRight ? 'Chính xác!' : 'Chưa đúng — đã thêm vào Sổ tay Ôn tập.'}</strong>
                </div>
                <div>{showVi && q.explanation_vi ? q.explanation_vi : q.explanation}</div>
              </div>
            )}
          </div>
        );
      })}

      <div className="quiz-footer">
        {!submitted ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={answeredCount < questions.length}
            onClick={handleSubmit}
          >
            {answeredCount === questions.length
              ? 'Nộp bài Quiz'
              : `Trả lời đủ câu (${answeredCount}/${questions.length})`}
          </button>
        ) : (
          <>
            <div className="quiz-result-summary">
              Kết quả: <strong>{correctCount}/{questions.length}</strong> (
              {Math.round((correctCount / questions.length) * 100)}%)
            </div>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSelected({});
                setSubmitted(false);
              }}
            >
              <RotateCcw size={14} /> Làm lại
            </button>
          </>
        )}
      </div>
    </div>
  );
}
