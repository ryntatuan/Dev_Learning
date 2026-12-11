const STORAGE_KEY = 'jsLearningHub_v1';

const DEFAULT_STATE = {
  version: 1,
  theme: 'dark',
  currentDay: 1,
  viewMode: 'step', // 'step' | 'full'
  exerciseMode: 'auto', // 'auto' | 'step' | 'full'
  sidebarCollapsed: false,
  completedDays: [],
  stepProgress: {},
  completedSteps: {},
  exerciseProgress: {},
  completedExercises: [],
  streak: {
    count: 0,
    lastStudyDate: null,
  },
  savedCode: {},
  quizScores: {},
  notes: {},
  bookmarks: [],
  capstoneMilestones: {},
};

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso() {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      streak: {
        ...DEFAULT_STATE.streak,
        ...(parsed.streak || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not persist state to localStorage:', err);
  }
}

export function touchStudyStreak(state) {
  const today = getTodayIso();
  const last = state.streak.lastStudyDate;

  if (last === today) return state;

  if (last === getYesterdayIso()) {
    state.streak.count += 1;
  } else {
    state.streak.count = 1;
  }
  state.streak.lastStudyDate = today;
  return state;
}

export function toggleDayCompleted(state, day) {
  const numDay = Number(day);
  const idx = state.completedDays.indexOf(numDay);
  if (idx === -1) {
    state.completedDays.push(numDay);
    state.completedDays.sort((a, b) => a - b);
    touchStudyStreak(state);
  } else {
    state.completedDays.splice(idx, 1);
  }
  saveState(state);
  return idx === -1;
}

export function markStepVisited(state, day, stepIndex) {
  const key = String(day);
  state.stepProgress[key] = stepIndex;
  if (!Array.isArray(state.completedSteps[key])) {
    state.completedSteps[key] = [];
  }
  if (!state.completedSteps[key].includes(stepIndex)) {
    state.completedSteps[key].push(stepIndex);
  }
  touchStudyStreak(state);
  saveState(state);
}

export function markExerciseSolved(state, taskId, solved = true) {
  const idx = state.completedExercises.indexOf(taskId);
  if (solved && idx === -1) {
    state.completedExercises.push(taskId);
    touchStudyStreak(state);
  } else if (!solved && idx !== -1) {
    state.completedExercises.splice(idx, 1);
  }
  saveState(state);
}

export function toggleExerciseSolved(state, taskId) {
  const isNowSolved = !state.completedExercises.includes(taskId);
  markExerciseSolved(state, taskId, isNowSolved);
  return isNowSolved;
}

export function saveQuizScore(state, day, score, total) {
  const key = String(day);
  const prev = state.quizScores[key];
  const bestScore = prev ? Math.max(prev.score, score) : score;
  state.quizScores[key] = {
    score: bestScore,
    lastScore: score,
    total,
    completedAt: getTodayIso(),
  };
  touchStudyStreak(state);
  saveState(state);
}

export function toggleBookmark(state, { day, stepIndex, label }) {
  const idx = state.bookmarks.findIndex(
    (b) => b.day === day && b.stepIndex === stepIndex
  );
  if (idx === -1) {
    state.bookmarks.push({ day, stepIndex, label });
  } else {
    state.bookmarks.splice(idx, 1);
  }
  saveState(state);
  return idx === -1;
}

export function isBookmarked(state, day, stepIndex) {
  return state.bookmarks.some((b) => b.day === day && b.stepIndex === stepIndex);
}

export function exportStateJson(state) {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(rawJson) {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object' || typeof parsed.version !== 'number') {
    throw new Error('Invalid backup file format (missing version field).');
  }
  const merged = {
    ...structuredClone(DEFAULT_STATE),
    ...parsed,
    streak: {
      ...DEFAULT_STATE.streak,
      ...(parsed.streak || {}),
    },
  };
  saveState(merged);
  return merged;
}

export function resetAllState() {
  const fresh = structuredClone(DEFAULT_STATE);
  saveState(fresh);
  return fresh;
}
