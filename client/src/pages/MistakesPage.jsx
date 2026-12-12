import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Brain, CheckCircle2, RefreshCw, XCircle } from 'lucide-react';
import { useLearningStore } from '../store/useLearningStore.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { rpcAwardLearningEvent } from '../services/rpcService.js';
import { syncMistakeReviewToCloud } from '../services/syncService.js';
import { getTodayVnIso } from '../utils/backupBridge.js';
import { useT } from '../config/i18n.js';
import { LanguageSwitcher } from '../components/common/LanguageSwitcher.jsx';

export function MistakesPage() {
  const { uiLang, t } = useT();
  const user = useAuthStore((s) => s.user);
  const mistakes = useLearningStore((s) => s.mistakes);
  const reviewMistakeLocal = useLearningStore((s) => s.reviewMistakeLocal);
  const awardLocalEvent = useLearningStore((s) => s.awardLocalEvent);
  const reconcileServerStats = useLearningStore((s) => s.reconcileServerStats);

  const [chosenMap, setChosenMap] = useState({});
  const [checkedMap, setCheckedMap] = useState({});

  const today = getTodayVnIso();
  // Keep snapshot of due IDs for this review session so answered cards stay visible with explanation
  const [sessionIds, setSessionIds] = useState(() =>
    (useLearningStore.getState().mistakes || [])
      .filter((m) => !m.mastered && (!m.next_review_date || m.next_review_date <= today))
      .map((m) => m.id)
  );

  const dueNowList = useMemo(
    () =>
      (mistakes || []).filter(
        (m) => !m.mastered && (!m.next_review_date || m.next_review_date <= today)
      ),
    [mistakes, today]
  );

  const reviewCards = useMemo(() => {
    const idSet = new Set(sessionIds);
    const fromSession = (mistakes || []).filter((m) => idSet.has(m.id));
    if (fromSession.length > 0) return fromSession;
    return dueNowList;
  }, [mistakes, sessionIds, dueNowList]);

  const upcomingCount = (mistakes || []).filter((m) => !m.mastered && m.next_review_date > today).length;
  const masteredCount = (mistakes || []).filter((m) => m.mastered).length;

  const handleRefreshSession = () => {
    setChosenMap({});
    setCheckedMap({});
    setSessionIds(dueNowList.map((m) => m.id));
  };

  const handleCheck = async (m) => {
    if (checkedMap[m.id] !== undefined) return;
    const chosen = chosenMap[m.id];
    if (!chosen) return;
    const isCorrect = chosen === m.correct_option_id;
    setCheckedMap((prev) => ({ ...prev, [m.id]: isCorrect }));
    reviewMistakeLocal(m.id, isCorrect);

    const updated = useLearningStore.getState().mistakes.find((x) => x.id === m.id);
    if (isCorrect) {
      awardLocalEvent('mistake_review', `${m.question_id}:${today}`, m.course_id);
      if (user) {
        try {
          const creditsGuard = useLearningStore.getState().purchaseVersion || 0;
          const rpcRes = await rpcAwardLearningEvent('mistake_review', m.course_id, `${m.question_id}:${today}`);
          reconcileServerStats(rpcRes, { creditsGuard });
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
            <ArrowLeft size={14} /> {t('backToHub')}
          </Link>
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Brain size={16} /> {t('mistakesTitle')}
          </strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LanguageSwitcher />
          <button type="button" className="btn btn-outline btn-sm" onClick={handleRefreshSession}>
            <RefreshCw size={14} /> {t('refresh')}
          </button>
        </div>
      </header>

      <main className="hub-main" style={{ maxWidth: 820 }}>
        <div className="hub-kpis">
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">{t('mistakesFilterDue', { count: dueNowList.length }).split(' (')[0]}</div>
            <div className="hub-kpi-value" style={{ color: 'var(--warning)' }}>{dueNowList.length}</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">{t('mistakesUpcoming')}</div>
            <div className="hub-kpi-value">{upcomingCount}</div>
          </div>
          <div className="hub-kpi-card">
            <div className="hub-kpi-label">{t('mistakesFilterMastered', { count: masteredCount }).split(' (')[0]}</div>
            <div className="hub-kpi-value" style={{ color: 'var(--success)' }}>{masteredCount}</div>
          </div>
        </div>

        {reviewCards.length === 0 ? (
          <div className="empty-state-card">
            <h3>{t('mistakesEmpty')}</h3>
            <p>{t('mistakesSub')}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {reviewCards.map((m) => {
              const snap = m.question_snapshot || {};
              const isChecked = checkedMap[m.id] !== undefined;
              const isRight = checkedMap[m.id] === true;
              const qText = uiLang === 'vi' && snap.question_vi ? snap.question_vi : snap.question;
              const expText = uiLang === 'vi' && snap.explanation_vi ? snap.explanation_vi : snap.explanation;

              return (
                <div key={m.id} className="quiz-question-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="track-pill">{m.course_id} • {m.lesson_id}</span>
                    <span className="badge-muted">
                      {t('mistakesStage', { stage: m.stage, fails: m.fail_count })}
                    </span>
                  </div>

                  <div className="quiz-q-title">{qText}</div>

                  <div className="quiz-options">
                    {(snap.options || []).map((opt) => {
                      const chosen = chosenMap[m.id] === opt.id;
                      let cls = 'quiz-option-btn';
                      if (!isChecked && chosen) cls += ' selected';
                      if (isChecked) {
                        if (opt.id === m.correct_option_id) cls += ' correct';
                        else if (chosen) cls += ' wrong';
                      }
                      const optText = uiLang === 'vi' && opt.text_vi ? opt.text_vi : opt.text;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isChecked}
                          className={cls}
                          onClick={() => setChosenMap((p) => ({ ...p, [m.id]: opt.id }))}
                        >
                          <span className="opt-letter">{opt.id.toUpperCase()}</span>
                          <span>{optText}</span>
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
                        {t('mistakesSubmitAnswer')} (+15 XP)
                      </button>
                    ) : (
                      <div className={`quiz-explanation ${isRight ? 'ok' : 'err'}`}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {isRight ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
                          <strong>
                            {isRight ? t('mistakesCorrectNext') : t('mistakesWrongReset')}
                          </strong>
                        </div>
                        <div style={{ marginTop: 4 }}>{expText}</div>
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
