import { getTrackTitle, LESSONS } from '../config/lessons.js';

export function createTopbar({ onToggleComplete, onSwitchTab, onToggleTheme, onOpenPlayground, onOpenNotes }) {
  const trackEl = document.getElementById('topbar-track');
  const titleEl = document.getElementById('topbar-title');
  const progressFillEl = document.getElementById('topbar-progress-fill');
  const progressTextEl = document.getElementById('topbar-progress-text');
  const markCompleteBtn = document.getElementById('mark-complete-btn');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const openSandboxBtn = document.getElementById('open-sandbox-btn');
  const openNotesBtn = document.getElementById('open-notes-btn');
  const tabBtns = Array.from(document.querySelectorAll('.topbar-tabs .tab-btn'));

  markCompleteBtn?.addEventListener('click', () => onToggleComplete());
  themeToggleBtn?.addEventListener('click', () => onToggleTheme());
  openSandboxBtn?.addEventListener('click', () => onOpenPlayground());
  openNotesBtn?.addEventListener('click', () => onOpenNotes?.());

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      onSwitchTab(tab);
    });
  });

  function render(state, currentLesson, activeTab) {
    const dayStr = String(currentLesson.day).padStart(2, '0');
    trackEl.textContent = getTrackTitle(currentLesson.track).split(':')[0];
    titleEl.textContent = `Day ${dayStr}: ${currentLesson.title}`;

    const pct = Math.round((state.completedDays.length / LESSONS.length) * 100);
    progressFillEl.style.width = `${pct}%`;
    progressTextEl.textContent = `${pct}%`;

const ICON_CHECK_CIRCLE = '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>';
const ICON_CIRCLE = '<svg class="ui-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/></svg>';
const ICON_SUN = '<svg class="ui-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
const ICON_MOON = '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

    const isDone = state.completedDays.includes(currentLesson.day);
    markCompleteBtn.classList.toggle('completed', isDone);
    markCompleteBtn.querySelector('.complete-icon').innerHTML = isDone ? ICON_CHECK_CIRCLE : ICON_CIRCLE;
    markCompleteBtn.querySelector('.complete-label').textContent = isDone ? 'Completed' : 'Mark Done';

    themeToggleBtn.innerHTML = state.theme === 'dark' ? ICON_SUN : ICON_MOON;

    tabBtns.forEach((btn) => {
      const isActive = btn.dataset.tab === activeTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });
  }

  return { render };
}
