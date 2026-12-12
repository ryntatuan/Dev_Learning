import { CheckCircle2, Gift } from 'lucide-react';
import { getTodayVnIso } from '../../utils/backupBridge.js';

export function DailyQuestsCard({ dailyQuests, onClaimChest }) {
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
        <strong>Nhiệm vụ hôm nay</strong>
        {q.chest_claimed ? (
          <span className="pill pill-ok">Đã nhận rương +60 XP</span>
        ) : (
          <button
            type="button"
            className={`btn btn-sm ${canClaim ? 'btn-success' : 'btn-outline'}`}
            disabled={!canClaim}
            onClick={onClaimChest}
          >
            <Gift size={14} /> {canClaim ? 'Mở Rương (+60 XP)' : 'Hoàn thành để mở'}
          </button>
        )}
      </div>

      <div className="quest-items">
        <div className={`quest-row${q.steps_done >= stepGoal ? ' done' : ''}`}>
          <CheckCircle2 size={14} />
          <span>Đọc {Math.min(q.steps_done, stepGoal)}/{stepGoal} bước lý thuyết</span>
        </div>
        <div className={`quest-row${practiceDone >= 1 ? ' done' : ''}`}>
          <CheckCircle2 size={14} />
          <span>Hoàn thành {Math.min(practiceDone, 1)}/1 Quiz hoặc Thử thách code</span>
        </div>
      </div>
    </div>
  );
}
