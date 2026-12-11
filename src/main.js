import { getLessonByDay } from './config/lessons.js';
import { loadProcessedLesson } from './core/markdownProcessor.js';
import {
  isBookmarked,
  loadState,
  markExerciseSolved,
  markStepVisited,
  resetAllState,
  saveQuizScore,
  saveState,
  toggleBookmark,
  toggleDayCompleted,
  toggleExerciseSolved,
} from './core/storage.js';
import { createSidebar } from './ui/sidebar.js';
import { createTopbar } from './ui/topbar.js';
import { createTheoryView } from './ui/theoryView.js';
import { createExerciseView } from './ui/exerciseView.js';
import { createQuizView } from './ui/quizView.js';
import { createDomPreviewView } from './ui/domPreviewView.js';
import { createCapstoneView } from './ui/capstoneView.js';
import { createNotesModal } from './ui/notesModal.js';
import { createSandboxDrawer } from './ui/sandboxDrawer.js';

let state = loadState();
let activeTab = 'theory';

if (window.location.protocol === 'file:') {
  document.getElementById('file-protocol-warning')?.classList.remove('hidden');
}

document.documentElement.setAttribute('data-theme', state.theme || 'dark');

if (window.innerWidth <= 900) {
  document.getElementById('sandbox-drawer')?.classList.add('hidden');
}

const sandboxDrawer = createSandboxDrawer({
  onCodeEdit: (contextKey, codeOrNull) => {
    if (codeOrNull === null) {
      delete state.savedCode[contextKey];
    } else {
      state.savedCode[contextKey] = codeOrNull;
    }
    saveState(state);
  },
});

const notesModal = createNotesModal({
  onSaveNote: (day, text) => {
    state.notes[String(day)] = text;
    saveState(state);
  },
  onNavigateBookmark: (day, stepIndex) => {
    switchTab('theory', false);
    navigateToDay(day, true, stepIndex);
  },
  onDeleteBookmark: (bm) => {
    toggleBookmark(state, bm);
    notesModal.render(state);
    refreshChrome();
  },
  onRestoreState: (restored) => {
    state = restored;
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');
    navigateToDay(state.currentDay || 1);
  },
  onResetAll: () => {
    state = resetAllState();
    document.documentElement.setAttribute('data-theme', state.theme || 'dark');
    navigateToDay(1);
    notesModal.render(state);
  },
});

const sidebar = createSidebar({
  onSelectDay: (day) => {
    if (activeTab === 'capstone') {
      activeTab = 'theory';
    }
    navigateToDay(day);
  },
  onToggleCollapse: () => {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    saveState(state);
    refreshChrome();
  },
  onOpenCapstone: () => {
    switchTab('capstone');
  },
  onOpenBackup: () => {
    notesModal.open(state, 'backup');
  },
});

const topbar = createTopbar({
  onToggleComplete: () => {
    toggleDayCompleted(state, state.currentDay);
    refreshChrome();
  },
  onSwitchTab: (tab) => {
    switchTab(tab);
  },
  onToggleTheme: () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    saveState(state);
    refreshChrome();
  },
  onOpenPlayground: () => {
    sandboxDrawer.toggle();
  },
  onOpenNotes: () => {
    notesModal.open(state, 'notes');
  },
});

function syncSandboxToTheoryStep(lesson, step, stepIdx) {
  markStepVisited(state, lesson.day, stepIdx);
  const key = `day${lesson.day}-step${stepIdx}`;
  sandboxDrawer.setContext({
    contextKey: key,
    label: `Day ${String(lesson.day).padStart(2, '0')} • Step ${stepIdx + 1}`,
    starterCode: step.defaultCode,
    savedCode: state.savedCode?.[key],
  });
}

function syncSandboxToChallenge(lesson, challenge, idx) {
  const key = challenge.id;
  sandboxDrawer.setContext({
    contextKey: key,
    label: `Day ${String(lesson.day).padStart(2, '0')} • Challenge ${idx + 1}`,
    starterCode: challenge.starterCode,
    savedCode: state.savedCode?.[key],
  });
}

function syncSandboxToExerciseTask(lesson, task, taskIdx) {
  state.exerciseProgress[String(lesson.day)] = taskIdx;
  saveState(state);
  const key = task.id;
  sandboxDrawer.setContext({
    contextKey: key,
    label: `Day ${String(lesson.day).padStart(2, '0')} • Task ${taskIdx + 1}`,
    starterCode: task.starterCode,
    savedCode: state.savedCode?.[key],
  });
}

const theoryView = createTheoryView({
  onTryIt: (code) => {
    sandboxDrawer.open(code, true, 'Snippet Try-It');
  },
  onSelectDay: (day) => navigateToDay(day),
  onStepChanged: (lesson, step, stepIdx) => {
    if (activeTab === 'theory') {
      syncSandboxToTheoryStep(lesson, step, stepIdx);
    }
  },
  onGoToExercises: () => switchTab('exercises'),
  onModeChange: (mode) => {
    state.viewMode = mode;
    saveState(state);
    theoryView.applyMode(mode);
  },
  onToggleBookmark: (entry) => {
    toggleBookmark(state, entry);
  },
  isStepBookmarked: (day, stepIndex) => isBookmarked(state, day, stepIndex),
});

const domPreviewView = createDomPreviewView({
  onSaveDomCode: (day, buffersOrNull) => {
    const key = `day${day}-dom`;
    if (buffersOrNull === null) delete state.savedCode[key];
    else state.savedCode[key] = buffersOrNull;
    saveState(state);
  },
});

const exerciseView = createExerciseView({
  onTryIt: (code) => {
    sandboxDrawer.open(code, true, 'Exercise Try-It');
  },
  onChallengeChanged: (lesson, ch, idx) => {
    if (activeTab === 'exercises') {
      syncSandboxToChallenge(lesson, ch, idx);
    }
  },
  onTaskChanged: (lesson, task, taskIdx) => {
    if (activeTab === 'exercises') {
      syncSandboxToExerciseTask(lesson, task, taskIdx);
    }
  },
  onRunChallengeTests: (challenge, { onResults, onError }) => {
    sandboxDrawer.runTests(challenge.tests, {
      onResults: (results) => {
        if (results.every((r) => r.passed)) {
          markExerciseSolved(state, challenge.id, true);
          refreshChrome();
        }
        onResults?.(results);
      },
      onError,
    });
  },
  onLoadSolution: (solutionCode) => {
    sandboxDrawer.setCode(solutionCode);
  },
  onToggleSolved: (taskId) => {
    toggleExerciseSolved(state, taskId);
    refreshChrome();
  },
  onModeChange: (subMode) => {
    updateSandboxVisibility();
    if (subMode === 'dom') {
      const lesson = getLessonByDay(state.currentDay);
      domPreviewView.renderDomStudio(lesson, state);
    }
  },
});

const quizView = createQuizView({
  onQuizCompleted: (day, score, total) => {
    saveQuizScore(state, day, score, total);
    refreshChrome();
  },
});

const capstoneView = createCapstoneView({
  onToggleMilestone: (id, checked) => {
    state.capstoneMilestones[id] = checked;
    saveState(state);
    capstoneView.render(state);
  },
  onJumpToDay: (day) => {
    activeTab = 'theory';
    navigateToDay(day);
  },
});

function updateSandboxVisibility() {
  if (window.innerWidth <= 900) return;
  const subMode = exerciseView.getSubMode();
  const shouldHide =
    activeTab === 'quiz' ||
    activeTab === 'capstone' ||
    (activeTab === 'exercises' && subMode === 'dom');
  sandboxDrawer.setVisible(!shouldHide);
}

function switchTab(tab, syncView = true) {
  activeTab = tab;
  document.getElementById('theory-view')?.classList.toggle('hidden', tab !== 'theory');
  document.getElementById('exercises-view')?.classList.toggle('hidden', tab !== 'exercises');
  document.getElementById('quiz-view')?.classList.toggle('hidden', tab !== 'quiz');
  document.getElementById('capstone-view')?.classList.toggle('hidden', tab !== 'capstone');

  const lesson = getLessonByDay(state.currentDay);

  if (syncView) {
    if (tab === 'theory') {
      const step = theoryView.getActiveStep();
      if (step) syncSandboxToTheoryStep(lesson, step, step.index);
    } else if (tab === 'exercises') {
      const active = exerciseView.getActiveItemForSandbox();
      if (active.kind === 'challenge' && active.item) {
        syncSandboxToChallenge(lesson, active.item, active.idx);
      } else if (active.kind === 'task' && active.item) {
        syncSandboxToExerciseTask(lesson, active.item, active.idx);
      } else if (active.kind === 'dom') {
        domPreviewView.renderDomStudio(lesson, state);
      }
    } else if (tab === 'quiz') {
      quizView.renderQuiz(lesson, state);
    } else if (tab === 'capstone') {
      capstoneView.render(state);
    }
  }

  updateSandboxVisibility();
  refreshChrome();
}

function refreshChrome() {
  const currentLesson = getLessonByDay(state.currentDay);
  sidebar.render(state);
  topbar.render(state, currentLesson, activeTab);
}

async function navigateToDay(day, updateHash = true, forcedStepIdx = null) {
  const lesson = getLessonByDay(day);
  state.currentDay = lesson.day;
  saveState(state);

  if (updateHash) {
    const targetHash = `#day-${lesson.day}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }

  // Ensure panel visibility matches activeTab
  document.getElementById('theory-view')?.classList.toggle('hidden', activeTab !== 'theory');
  document.getElementById('exercises-view')?.classList.toggle('hidden', activeTab !== 'exercises');
  document.getElementById('quiz-view')?.classList.toggle('hidden', activeTab !== 'quiz');
  document.getElementById('capstone-view')?.classList.toggle('hidden', activeTab !== 'capstone');

  refreshChrome();

  try {
    const processed = await loadProcessedLesson(lesson);
    theoryView.renderLesson(lesson, processed, state, forcedStepIdx);
    exerciseView.renderExercises(lesson, processed, state);
    quizView.renderQuiz(lesson, state);

    if (activeTab === 'exercises') {
      const active = exerciseView.getActiveItemForSandbox();
      if (active.kind === 'challenge' && active.item) {
        syncSandboxToChallenge(lesson, active.item, active.idx);
      } else if (active.kind === 'task' && active.item) {
        syncSandboxToExerciseTask(lesson, active.item, active.idx);
      } else if (active.kind === 'dom') {
        domPreviewView.renderDomStudio(lesson, state);
      }
    }
    updateSandboxVisibility();
  } catch (err) {
    theoryView.renderError(lesson, err);
  }
}

window.addEventListener('hashchange', () => {
  const match = window.location.hash.match(/^#day-(\d+)$/);
  if (match) {
    const day = Number(match[1]);
    if (day !== state.currentDay) {
      navigateToDay(day, false);
    }
  }
});

// Global Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === '`') {
    e.preventDefault();
    sandboxDrawer.toggle();
  } else if (e.altKey && e.key === 'ArrowLeft' && activeTab === 'theory') {
    e.preventDefault();
    theoryView.stepRelative(-1);
  } else if (e.altKey && e.key === 'ArrowRight' && activeTab === 'theory') {
    e.preventDefault();
    theoryView.stepRelative(1);
  }
});

(function init() {
  const hashMatch = window.location.hash.match(/^#day-(\d+)$/);
  const startDay = hashMatch ? Number(hashMatch[1]) : state.currentDay || 1;
  navigateToDay(startDay, !hashMatch);
})();
