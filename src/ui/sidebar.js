import { LESSONS, TRACKS } from '../config/lessons.js';

export function createSidebar({ onSelectDay, onToggleCollapse, onOpenCapstone, onOpenBackup }) {
  const appShellEl = document.getElementById('app-shell');
  const sidebarEl = document.getElementById('sidebar');
  const backdropEl = document.getElementById('sidebar-backdrop');
  const navEl = document.getElementById('sidebar-nav');
  const searchInput = document.getElementById('lesson-search');
  const completedCountEl = document.getElementById('sidebar-completed-count');
  const streakCountEl = document.getElementById('sidebar-streak-count');
  const toggleBtn = document.getElementById('sidebar-toggle-btn');
  const closeBtn = document.getElementById('sidebar-close-btn');
  const capstoneBtn = document.getElementById('sidebar-capstone-btn');
  const backupBtn = document.getElementById('sidebar-backup-btn');

  capstoneBtn?.addEventListener('click', () => {
    onOpenCapstone?.();
    if (isMobile()) closeMobile();
  });

  backupBtn?.addEventListener('click', () => {
    onOpenBackup?.();
    if (isMobile()) closeMobile();
  });

  const collapsedTracks = new Set();

  function isMobile() {
    return window.innerWidth <= 900;
  }

  function openMobile() {
    sidebarEl.classList.add('open');
    backdropEl.classList.remove('hidden');
  }

  function closeMobile() {
    sidebarEl.classList.remove('open');
    backdropEl.classList.add('hidden');
  }

  toggleBtn?.addEventListener('click', () => {
    if (isMobile()) {
      if (sidebarEl.classList.contains('open')) {
        closeMobile();
      } else {
        openMobile();
      }
    } else {
      onToggleCollapse?.();
    }
  });

  closeBtn?.addEventListener('click', closeMobile);
  backdropEl?.addEventListener('click', closeMobile);

  searchInput?.addEventListener('input', () => {
    render(lastState);
  });

  let lastState = null;

  function render(state) {
    lastState = state;
    appShellEl.classList.toggle('sidebar-collapsed', Boolean(state.sidebarCollapsed));

    const query = (searchInput?.value || '').trim().toLowerCase();
    const completedSet = new Set(state.completedDays);

    completedCountEl.textContent = `${state.completedDays.length}/${LESSONS.length}`;
    if (streakCountEl) streakCountEl.textContent = `${state.streak.count}d`;

    navEl.innerHTML = '';

    TRACKS.forEach((track) => {
      const trackLessons = LESSONS.filter((lesson) => {
        if (lesson.track !== track.id) return false;
        if (!query) return true;
        const dayStr = `day ${String(lesson.day).padStart(2, '0')} day ${lesson.day}`;
        return (
          lesson.title.toLowerCase().includes(query) ||
          lesson.keywords.toLowerCase().includes(query) ||
          dayStr.includes(query)
        );
      });

      if (trackLessons.length === 0) return;

      const group = document.createElement('div');
      group.className = 'track-group';
      if (collapsedTracks.has(track.id) && !query) {
        group.classList.add('collapsed');
      }

      const headerBtn = document.createElement('button');
      headerBtn.type = 'button';
      headerBtn.className = 'track-toggle';
      headerBtn.innerHTML = `<span>${track.title}</span><span>${group.classList.contains('collapsed') ? '▸' : '▾'}</span>`;
      headerBtn.addEventListener('click', () => {
        if (collapsedTracks.has(track.id)) {
          collapsedTracks.delete(track.id);
        } else {
          collapsedTracks.add(track.id);
        }
        render(state);
      });

      const itemsWrap = document.createElement('div');
      itemsWrap.className = 'track-items';

      trackLessons.forEach((lesson) => {
        const isCompleted = completedSet.has(lesson.day);
        const isActive = state.currentDay === lesson.day;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lesson-item${isActive ? ' active' : ''}`;
        btn.dataset.day = String(lesson.day);

        const dotClass = isCompleted ? ' done' : isActive ? ' active' : '';
        const dotInner = isCompleted
          ? '<svg class="ui-icon" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>'
          : isActive
            ? '<span class="status-dot-solid"></span>'
            : '<span class="status-ring"></span>';
        const dayLabel = String(lesson.day).padStart(2, '0');

        btn.innerHTML = `
          <span class="lesson-status-dot${dotClass}">${dotInner}</span>
          <span class="lesson-day-num">${dayLabel}</span>
          <span class="lesson-name">${lesson.title}</span>
        `;

        btn.addEventListener('click', () => {
          onSelectDay(lesson.day);
          if (isMobile()) closeMobile();
        });

        itemsWrap.appendChild(btn);
      });

      group.appendChild(headerBtn);
      group.appendChild(itemsWrap);
      navEl.appendChild(group);
    });
  }

  return { render };
}
