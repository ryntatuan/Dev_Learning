import { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore.js';

export function GuestMergeConfirmModal() {
  const pending = useAuthStore((s) => s.pendingGuestMerge);
  const confirmMerge = useAuthStore((s) => s.confirmGuestMerge);
  const discardMerge = useAuthStore((s) => s.discardGuestMerge);
  const [busy, setBusy] = useState(false);

  if (!pending) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <strong>Phát hiện tiến độ học thử (Guest)</strong>
        </div>
        <div className="modal-body">
          <p style={{ marginTop: 0 }}>
            Trình duyệt này đang lưu tiến độ học ở chế độ Guest. Bạn có muốn{' '}
            <strong>gộp tiến độ, ghi chú và bookmark</strong> này vào tài khoản Cloud của bạn không?
          </p>
          <p className="badge-muted">
            (Nếu đang dùng chung máy với người khác, hãy chọn Bỏ qua để tránh gộp nhầm dữ liệu.)
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={discardMerge}>
              Bỏ qua &amp; Xóa bản nháp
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
              {busy ? 'Đang đồng bộ...' : 'Gộp vào tài khoản'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
