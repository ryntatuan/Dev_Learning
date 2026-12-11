import { exportStateJson, importStateJson } from '../core/storage.js';

export function createNotesModal({ onSaveNote, onNavigateBookmark, onDeleteBookmark, onRestoreState, onResetAll }) {
  const modalEl = document.getElementById('notes-modal');
  const closeBtn = document.getElementById('notes-modal-close');
  const tabBtns = Array.from(document.querySelectorAll('.modal-tab-btn'));
  const panes = {
    notes: document.getElementById('modal-pane-notes'),
    bookmarks: document.getElementById('modal-pane-bookmarks'),
    backup: document.getElementById('modal-pane-backup'),
  };

  const noteTitleEl = document.getElementById('notes-day-label');
  const noteTextarea = document.getElementById('notes-textarea');
  const noteSavedStatus = document.getElementById('notes-saved-status');
  const bookmarksListEl = document.getElementById('bookmarks-list');

  const exportBtn = document.getElementById('backup-export-btn');
  const importInput = document.getElementById('backup-import-input');
  const resetAllBtn = document.getElementById('backup-reset-btn');
  const backupStatusEl = document.getElementById('backup-status');

  let activeModalTab = 'notes';
  let currentState = null;

  function switchModalTab(tab) {
    activeModalTab = tab;
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.modalTab === tab));
    Object.entries(panes).forEach(([k, el]) => {
      el?.classList.toggle('hidden', k !== tab);
    });
  }

  tabBtns.forEach((b) => {
    b.addEventListener('click', () => switchModalTab(b.dataset.modalTab));
  });

  closeBtn?.addEventListener('click', close);
  modalEl?.addEventListener('click', (e) => {
    if (e.target === modalEl) close();
  });

  let noteTimer = null;
  noteTextarea?.addEventListener('input', () => {
    if (!currentState) return;
    noteSavedStatus.textContent = 'Saving...';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      onSaveNote?.(currentState.currentDay, noteTextarea.value);
      noteSavedStatus.textContent = 'Saved ✓';
    }, 250);
  });

  exportBtn?.addEventListener('click', () => {
    if (!currentState) return;
    const json = exportStateJson(currentState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `js-learning-hub-backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    backupStatusEl.textContent = 'Exported backup JSON file.';
  });

  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = importStateJson(text);
      onRestoreState?.(restored);
      backupStatusEl.textContent = 'Backup restored successfully!';
      render(restored);
    } catch (err) {
      backupStatusEl.textContent = `Import failed: ${err.message}`;
    } finally {
      importInput.value = '';
    }
  });

  resetAllBtn?.addEventListener('click', () => {
    if (!window.confirm('Reset all learning progress, saved code, notes, and quiz scores?')) return;
    onResetAll?.();
    backupStatusEl.textContent = 'All progress has been reset.';
  });

  function render(state) {
    currentState = state;
    const dayStr = String(state.currentDay).padStart(2, '0');
    noteTitleEl.textContent = `Personal Notes — Day ${dayStr}`;
    noteTextarea.value = state.notes?.[String(state.currentDay)] || '';
    noteSavedStatus.textContent = '';

    bookmarksListEl.innerHTML = '';
    if (!state.bookmarks || state.bookmarks.length === 0) {
      bookmarksListEl.innerHTML = '<div class="empty-state-card">No bookmarks yet. Click ☆ Bookmark on any theory step to save it here.</div>';
    } else {
      state.bookmarks.forEach((bm) => {
        const row = document.createElement('div');
        row.className = 'bookmark-row';

        const linkBtn = document.createElement('button');
        linkBtn.type = 'button';
        linkBtn.className = 'bookmark-jump-btn';
        linkBtn.innerHTML = `<span class="track-pill">Day ${String(bm.day).padStart(2, '0')}</span> <span>${bm.label}</span>`;
        linkBtn.addEventListener('click', () => {
          onNavigateBookmark?.(bm.day, bm.stepIndex);
          close();
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'btn btn-ghost btn-sm';
        delBtn.textContent = '✕';
        delBtn.title = 'Remove bookmark';
        delBtn.addEventListener('click', () => {
          onDeleteBookmark?.(bm);
        });

        row.appendChild(linkBtn);
        row.appendChild(delBtn);
        bookmarksListEl.appendChild(row);
      });
    }
  }

  function open(state, tab = 'notes') {
    switchModalTab(tab);
    render(state);
    modalEl.classList.remove('hidden');
  }

  function close() {
    modalEl.classList.add('hidden');
  }

  return { open, close, render };
}
