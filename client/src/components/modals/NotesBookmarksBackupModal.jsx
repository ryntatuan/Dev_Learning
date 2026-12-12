import { useEffect, useState } from 'react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import { exportHubBackup } from '../../utils/backupBridge.js';
import { useLearningStore } from '../../store/useLearningStore.js';
import { flushPendingSyncs } from '../../services/syncService.js';
import { useT } from '../../config/i18n.js';

export function NotesBookmarksBackupModal({
  open,
  initialTab = 'notes',
  course,
  lesson,
  courseProgress,
  onClose,
  onSaveNote,
  onJumpBookmark,
  onDeleteBookmark,
  onImportBackup,
  onResetAll,
}) {
  const { t } = useT();
  const [tab, setTab] = useState(initialTab);
  const [noteText, setNoteText] = useState('');
  const [backupStatus, setBackupStatus] = useState('');

  const bookmarks = courseProgress?.bookmarks || [];

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!course || !lesson) return;
    const raw = courseProgress?.notes?.[lesson.id];
    const txt = typeof raw === 'string' ? raw : raw?.text || '';
    setNoteText(txt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id, lesson?.id, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        flushPendingSyncs();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleClose = () => {
    flushPendingSyncs();
    onClose?.();
  };

  const handleExport = () => {
    const json = exportHubBackup(useLearningStore.getState());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dev-learning-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus(t('backupExportSuccess'));
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup?.(text);
      setBackupStatus(t('backupImportSuccess'));
    } catch (err) {
      setBackupStatus(`${t('backupImportError')}${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="dialog"
      aria-modal="true"
      aria-label={t('notesModalTitle')}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div className="modal-tabs" role="tablist">
            <button
              type="button"
              className={`modal-tab-btn${tab === 'notes' ? ' active' : ''}`}
              onClick={() => setTab('notes')}
            >
              {t('notesTab')}
            </button>
            <button
              type="button"
              className={`modal-tab-btn${tab === 'bookmarks' ? ' active' : ''}`}
              onClick={() => setTab('bookmarks')}
            >
              {t('bookmarksTab', { count: bookmarks.length })}
            </button>
            <button
              type="button"
              className={`modal-tab-btn${tab === 'backup' ? ' active' : ''}`}
              onClick={() => setTab('backup')}
            >
              {t('backupTab')}
            </button>
          </div>
          <button type="button" className="icon-btn" aria-label={t('closeLabel')} onClick={handleClose}>
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {tab === 'notes' && (
            <div>
              {lesson ? (
                <>
                  <div className="modal-pane-head">
                    <strong>{t('notesTab')} — {lesson.title}</strong>
                    <span className="badge-muted">{t('notesAutoSaved')}</span>
                  </div>
                  <textarea
                    className="notes-textarea"
                    value={noteText}
                    placeholder={t('notesPlaceholder')}
                    onBlur={() => flushPendingSyncs()}
                    onChange={(e) => {
                      setNoteText(e.target.value);
                      onSaveNote?.(course.id, lesson.id, e.target.value);
                    }}
                  />
                </>
              ) : (
                <div className="empty-state-card">{t('notesNoLesson')}</div>
              )}
            </div>
          )}

          {tab === 'bookmarks' && (
            <div className="bookmarks-list">
              {bookmarks.length === 0 ? (
                <div className="empty-state-card">{t('bookmarksEmpty')}</div>
              ) : (
                bookmarks.map((bm) => (
                  <div key={`${bm.lessonId}::${bm.stepId}`} className="bookmark-row">
                    <button
                      type="button"
                      className="bookmark-jump-btn"
                      onClick={() => {
                        onJumpBookmark?.(course.id, bm.lessonId, bm.stepId);
                        handleClose();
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
              <p className="quiz-sub">{t('backupImportLabel')}</p>
              <div className="backup-actions">
                <button type="button" className="btn btn-primary" onClick={handleExport}>
                  <Download size={14} /> {t('backupExportBtn')}
                </button>
                <label className="btn btn-outline" style={{ cursor: 'pointer' }}>
                  <Upload size={14} /> {t('backupImportBtn')}
                  <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportFile} />
                </label>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => {
                    if (window.confirm(t('backupResetConfirm'))) {
                      onResetAll?.();
                      setBackupStatus(t('backupResetSuccess'));
                    }
                  }}
                >
                  <Trash2 size={14} /> {t('backupResetBtn')}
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
