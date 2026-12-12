import { useEffect, useState } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import { exportHubBackup } from '../../utils/backupBridge.js';

export function NotesBookmarksBackupModal({
  open,
  initialTab = 'notes',
  course,
  lesson,
  storeState,
  onClose,
  onSaveNote,
  onJumpBookmark,
  onDeleteBookmark,
  onImportBackup,
  onResetAll,
}) {
  const [tab, setTab] = useState(initialTab);
  const [noteText, setNoteText] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const courseProgress = course ? storeState.courses?.[course.id] || {} : {};
  const bookmarks = courseProgress.bookmarks || [];

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!course || !lesson) return;
    const raw = courseProgress.notes?.[lesson.id];
    const txt = typeof raw === 'string' ? raw : raw?.text || '';
    setNoteText(txt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, lesson?.id, open]);

  if (!open) return null;

  const handleExport = () => {
    const json = exportHubBackup(storeState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dev-learning-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus('Đã tải file backup JSON (v2).');
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup?.(text);
      setBackupStatus('Đã khôi phục dữ liệu thành công (hỗ trợ cả jsLearningHub_v1 & v2)!');
    } catch (err) {
      setBackupStatus(`Lỗi import: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-tabs">
            <button
              type="button"
              className={`modal-tab-btn${tab === 'notes' ? ' active' : ''}`}
              onClick={() => setTab('notes')}
            >
              Ghi chú bài học
            </button>
            <button
              type="button"
              className={`modal-tab-btn${tab === 'bookmarks' ? ' active' : ''}`}
              onClick={() => setTab('bookmarks')}
            >
              Bookmarks ({bookmarks.length})
            </button>
            <button
              type="button"
              className={`modal-tab-btn${tab === 'backup' ? ' active' : ''}`}
              onClick={() => setTab('backup')}
            >
              Sao lưu &amp; Import
            </button>
          </div>
          <button type="button" className="icon-btn" aria-label="Đóng" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {tab === 'notes' && (
            <div>
              {lesson ? (
                <>
                  <div className="modal-pane-head">
                    <strong>Ghi chú — {lesson.title}</strong>
                    <span className="badge-muted">Tự động lưu</span>
                  </div>
                  <textarea
                    className="notes-textarea"
                    value={noteText}
                    placeholder="Viết tóm tắt, cú pháp cần nhớ hoặc câu hỏi cho bài này..."
                    onChange={(e) => {
                      setNoteText(e.target.value);
                      onSaveNote?.(course.id, lesson.id, e.target.value);
                    }}
                  />
                </>
              ) : (
                <div className="empty-state-card">Mở một bài học bất kỳ để ghi chú riêng cho bài đó.</div>
              )}
            </div>
          )}

          {tab === 'bookmarks' && (
            <div className="bookmarks-list">
              {bookmarks.length === 0 ? (
                <div className="empty-state-card">Chưa có bookmark nào trong khóa này.</div>
              ) : (
                bookmarks.map((bm) => (
                  <div key={`${bm.lessonId}::${bm.stepId}`} className="bookmark-row">
                    <button
                      type="button"
                      className="bookmark-jump-btn"
                      onClick={() => {
                        onJumpBookmark?.(course.id, bm.lessonId, bm.stepId);
                        onClose();
                      }}
                    >
                      <span className="track-pill">{bm.lessonId}</span>
                      <span>{bm.label}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteBookmark?.(course.id, bm)}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'backup' && (
            <div>
              <p className="quiz-sub">
                Xuất toàn bộ tiến độ đa khóa học, ghi chú, bookmark, điểm Quiz sang JSON — hoặc{' '}
                <strong>Import trực tiếp file backup từ bản cũ (<code>jsLearningHub_v1</code>)</strong> khi chuyển từ GitHub Pages sang Vercel.
              </p>
              <div className="backup-actions">
                <button type="button" className="btn btn-primary" onClick={handleExport}>
                  <Download size={14} /> Xuất Backup JSON
                </button>
                <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> Import JSON (v1 / v2)
                  <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
                </label>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => {
                    if (window.confirm('Xóa toàn bộ tiến độ học tập trên trình duyệt này?')) {
                      onResetAll?.();
                      setBackupStatus('Đã đặt lại toàn bộ dữ liệu local.');
                    }
                  }}
                >
                  <Trash2 size={14} /> Xóa toàn bộ
                </button>
              </div>
              {backupStatus && (
                <p className="badge-muted" style={{ marginTop: 12, color: 'var(--success)' }}>
                  {backupStatus}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
