import { CheckCircle2, Gift } from 'lucide-react';
import { getTodayVnIso } from '../../utils/backupBridge.js';
import { useT } from '../../config/i18n.js';

export function DailyQuestsCard({ dailyQuests, onClaimChest }) {
  const { t } = useT();
  const today = getTodayVnIso();
  const q = dailyQuests?.quest_date === today
    ? dailyQuests
    : { steps_done: 0, challenges_done: 0, quizzes_done: 0, chest_claimed: false };

  const stepGoal = 3;
  const practiceDone = Math.max(q.challenges_done || 0, q.quizzes_done || 0);
  const canClaim = !q.chest_claimed && q.steps_done >= stepGoal && practiceDone >= 1;

  return (
    <div className="quests-card">
      <div className="quests-head">
        <strong>{t('questsTitle')}</strong>
        {q.chest_claimed ? (
          <span className="pill pill-ok">{t('questsChestClaimed')}</span>
        ) : (
          <button
            type="button"
            className={`btn btn-sm ${canClaim ? 'btn-success' : 'btn-outline'}`}
            disabled={!canClaim}
            onClick={onClaimChest}
          >
            <Gift size={14} /> {canClaim ? t('questsClaimChest') : 'Complete to unlock'}
          </button>
        )}
      </div>

      <div className="quest-items">
        <div className={`quest-row${q.steps_done >= stepGoal ? ' done' : ''}`}>
          <CheckCircle2 size={14} />
          <span>{t('questsSteps')} ({Math.min(q.steps_done, stepGoal)}/{stepGoal})</span>
        </div>
        <div className={`quest-row${practiceDone >= 1 ? ' done' : ''}`}>
          <CheckCircle2 size={14} />
          <span>{t('questsOrChallenges')} ({Math.min(practiceDone, 1)}/1)</span>
        </div>
      </div>
    </div>
  );
}
