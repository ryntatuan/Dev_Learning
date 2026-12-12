import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Gift, X } from 'lucide-react';
import { REWARD_SCHEDULE } from '../../config/gamificationRules.js';
import { useT } from '../../config/i18n.js';

export function ChestRewardModal({ open, onClose }) {
  const { t } = useT();
  const reward = REWARD_SCHEDULE.daily_chest;

  useEffect(() => {
    if (!open) return;
    try {
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
    } catch {}
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chest-modal-title"
    >
      <div className="modal-card" style={{ maxWidth: 400, textAlign: 'center' }}>
        <div className="modal-header">
          <strong id="chest-modal-title">{t('chestModalTitle')}</strong>
          <button type="button" className="icon-btn" aria-label={t('closeLabel')} onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: '28px 22px' }}>
          <div style={{ color: 'var(--warning)', marginBottom: 10 }}>
            <Gift size={44} />
          </div>
          <h2 style={{ margin: '0 0 8px' }}>+{reward.xp} XP &amp; +{reward.credits} Credits</h2>
          <p className="quiz-sub">{t('chestModalSub')}</p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={onClose}>
            {t('chestCollect')}
          </button>
        </div>
      </div>
    </div>
  );
}
