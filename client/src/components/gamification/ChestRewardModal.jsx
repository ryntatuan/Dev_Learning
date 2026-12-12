import { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Gift, X } from 'lucide-react';

export function ChestRewardModal({ open, onClose }) {
  useEffect(() => {
    if (!open) return;
    try {
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.6 } });
    } catch {}
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 400, textAlign: 'center' }}>
        <div className="modal-header">
          <strong>Rương Thưởng Ngày!</strong>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="modal-body" style={{ padding: '28px 22px' }}>
          <div style={{ color: 'var(--warning)', marginBottom: 10 }}>
            <Gift size={44} />
          </div>
          <h2 style={{ margin: '0 0 8px' }}>+60 XP &amp; +25 Credits</h2>
          <p className="quiz-sub">
            Bạn đã hoàn thành mục tiêu học tập hôm nay. Duy trì chuỗi ngày học để thăng hạng giải đấu tuần!
          </p>
          <button type="button" className="btn btn-primary" style={{ marginTop: 18 }} onClick={onClose}>
            Tuyệt vời!
          </button>
        </div>
      </div>
    </div>
  );
}
