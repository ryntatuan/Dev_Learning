import { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useT } from '../../config/i18n.js';

export function GuestMergeConfirmModal() {
  const { t } = useT();
  const pending = useAuthStore((s) => s.pendingGuestMerge);
  const confirmMerge = useAuthStore((s) => s.confirmGuestMerge);
  const discardMerge = useAuthStore((s) => s.discardGuestMerge);
  const [busy, setBusy] = useState(false);

  if (!pending) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <strong>{t('mergeTitle')}</strong>
        </div>
        <div className="modal-body">
          <p style={{ marginTop: 0 }}>{t('mergeDesc')}</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={discardMerge}>
              {t('mergeDiscard')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await confirmMerge();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? t('syncingLabel') : t('mergeConfirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
