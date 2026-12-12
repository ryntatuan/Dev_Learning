export const GUEST_STORAGE_KEY = 'devHub_guest_v2';

const dayNumToLessonId = (day) => `day-${String(Number(day)).padStart(2, '0')}`;

export function getTodayVnIso(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/**
 * Merges two per-course progress buckets strictly following the v2 Merge Matrix:
 * - completedLessons, completedSteps, completedExercises, bookmarks -> Union
 * - quizScores -> Max bestScore
 * - notes, savedCode -> Last-Write-Wins per key using updatedAt
 * - capstoneMilestones -> Logical OR
 */
export function mergeCourseBuckets(base = {}, incoming = {}) {
  const nowIso = new Date().toISOString();

  const completedLessons = Array.from(
    new Set([...(base.completedLessons || []), ...(incoming.completedLessons || [])])
  );

  const completedExercises = Array.from(
    new Set([...(base.completedExercises || []), ...(incoming.completedExercises || [])])
  );

  const completedSteps = { ...(base.completedSteps || {}) };
  for (const [lid, arr] of Object.entries(incoming.completedSteps || {})) {
    completedSteps[lid] = Array.from(new Set([...(completedSteps[lid] || []), ...(arr || [])]));
  }

  const stepProgress = { ...(base.stepProgress || {}), ...(incoming.stepProgress || {}) };

  const quizScores = { ...(base.quizScores || {}) };
  for (const [lid, q] of Object.entries(incoming.quizScores || {})) {
    const prev = quizScores[lid];
    const qBest = q?.bestScore ?? q?.score ?? 0;
    const prevBest = prev?.bestScore ?? prev?.score ?? -1;
    if (!prev || qBest >= prevBest) {
      quizScores[lid] = {
        bestScore: Math.max(qBest, prevBest),
        total: q?.total ?? prev?.total ?? 0,
        updatedAt: q?.updatedAt || nowIso,
      };
    }
  }

  const notes = mergeTimestampedMap(base.notes || {}, incoming.notes || {}, 'text');
  const savedCode = mergeTimestampedMap(base.savedCode || {}, incoming.savedCode || {}, 'code');

  const bmMap = new Map();
  for (const bm of [...(base.bookmarks || []), ...(incoming.bookmarks || [])]) {
    if (!bm?.lessonId || !bm?.stepId) continue;
    bmMap.set(`${bm.lessonId}::${bm.stepId}`, bm);
  }

  const capstoneMilestones = { ...(base.capstoneMilestones || {}) };
  for (const [k, v] of Object.entries(incoming.capstoneMilestones || {})) {
    capstoneMilestones[k] = Boolean(capstoneMilestones[k] || v);
  }

  return {
    currentLessonId: incoming.currentLessonId || base.currentLessonId || null,
    completedLessons,
    stepProgress,
    completedSteps,
    completedExercises,
    quizScores,
    notes,
    bookmarks: Array.from(bmMap.values()),
    savedCode,
    capstoneMilestones,
  };
}

function mergeTimestampedMap(mapA, mapB, valueField) {
  const out = {};
  const keys = new Set([...Object.keys(mapA), ...Object.keys(mapB)]);
  for (const k of keys) {
    const a = normalizeTimestampedEntry(mapA[k], valueField);
    const b = normalizeTimestampedEntry(mapB[k], valueField);
    if (!a) out[k] = b;
    else if (!b) out[k] = a;
    else out[k] = (b.updatedAt || '') >= (a.updatedAt || '') ? b : a;
  }
  return out;
}

function normalizeTimestampedEntry(raw, field) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'string') return { [field]: raw, updatedAt: '1970-01-01T00:00:00.000Z' };
  if (typeof raw === 'object') return raw;
  return null;
}

/**
 * Converts either legacy jsLearningHub_v1 JSON or v2 backup JSON into v2 structure.
 */
export function parseAndConvertBackup(rawJson) {
  const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('File backup JSON không hợp lệ.');
  }

  // Case 1: Already v2
  if (parsed.version === 2 && parsed.courses) {
    return parsed;
  }

  // Case 2: Legacy jsLearningHub_v1
  if (parsed.version === 1 || Array.isArray(parsed.completedDays)) {
    const nowIso = new Date().toISOString();
    const completedLessons = (parsed.completedDays || []).map(dayNumToLessonId);

    const quizScores = {};
    for (const [dayKey, q] of Object.entries(parsed.quizScores || {})) {
      quizScores[dayNumToLessonId(dayKey)] = {
        bestScore: q.score ?? q.bestScore ?? 0,
        total: q.total ?? 3,
        updatedAt: q.completedAt || nowIso,
      };
    }

    const notes = {};
    for (const [dayKey, text] of Object.entries(parsed.notes || {})) {
      if (typeof text === 'string' && text.trim()) {
        notes[dayNumToLessonId(dayKey)] = { text, updatedAt: nowIso };
      }
    }

    const savedCode = {};
    for (const [k, v] of Object.entries(parsed.savedCode || {})) {
      savedCode[k] = { code: v, updatedAt: nowIso };
    }

    const bookmarks = (parsed.bookmarks || []).map((bm) => ({
      lessonId: dayNumToLessonId(bm.day || 1),
      stepId: `${dayNumToLessonId(bm.day || 1)}--step-${(bm.stepIndex || 0) + 1}`,
      label: bm.label || `Day ${bm.day}`,
      createdAt: nowIso,
    }));

    return {
      version: 2,
      theme: parsed.theme || 'dark',
      activeCourseId: 'js-30-days',
      courses: {
        'js-30-days': {
          currentLessonId: parsed.currentDay ? dayNumToLessonId(parsed.currentDay) : 'day-01',
          completedLessons,
          stepProgress: {},
          completedSteps: {},
          completedExercises: parsed.completedExercises || [],
          quizScores,
          notes,
          bookmarks,
          savedCode,
          capstoneMilestones: parsed.capstoneMilestones || {},
        },
      },
      stats: {
        current_streak: parsed.streak?.count || 0,
        last_active_date: parsed.streak?.lastStudyDate || null,
      },
    };
  }

  throw new Error('Định dạng file backup không được hỗ trợ.');
}

export function exportHubBackup(state) {
  return JSON.stringify(
    {
      version: 2,
      exportedAt: new Date().toISOString(),
      theme: state.theme,
      activeCourseId: state.activeCourseId,
      courses: state.courses,
      stats: state.stats,
      mistakes: state.mistakes,
      inventory: state.inventory,
      achievements: state.achievements,
      activityLog: state.activityLog,
    },
    null,
    2
  );
}

/**
 * Safely switches Zustand local storage namespace between guest and authenticated user cache.
 */
export function getStorageKeyForUser(userId) {
  return userId ? `devHub_user_${userId}_v2` : GUEST_STORAGE_KEY;
}

export function clearUserLocalCache(userId) {
  if (!userId) return;
  try {
    localStorage.removeItem(getStorageKeyForUser(userId));
  } catch {}
}
