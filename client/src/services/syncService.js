import { isCloudEnabled, supabase } from '../config/supabase.js';
import { addDaysIso, getTodayVnIso, GUEST_STORAGE_KEY, mergeCourseBuckets } from '../utils/backupBridge.js';

const pendingTimers = new Map();
const pendingPayloads = new Map();
const retryCounts = new Map();
const inFlightKeys = new Set();
const inFlightChains = new Map();
let syncStatusListener = null;

const PENDING_GUEST_STATE_KEY = 'devHub_guest_pending_v2';
const MAX_REFS_PER_MERGE = 50;

export function setSyncStatusListener(fn) {
  syncStatusListener = fn;
}

function notifySyncStatus(status) {
  try {
    syncStatusListener?.(status);
  } catch {}
}

export function readPendingGuestState() {
  try {
    const raw = localStorage.getItem(PENDING_GUEST_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writePendingGuestState(state) {
  try {
    if (!state) {
      localStorage.removeItem(PENDING_GUEST_STATE_KEY);
    } else {
      localStorage.setItem(PENDING_GUEST_STATE_KEY, JSON.stringify(state));
    }
  } catch {}
}

export function clearPendingGuestState() {
  writePendingGuestState(null);
}

export function readUnmergedGuestState() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    const st = parsed?.state || null;
    const pending = readPendingGuestState();

    const hasCourses = st
      ? Object.values(st.courses || {}).some(
          (c) =>
            (c.completedLessons?.length || 0) > 0 ||
            Object.keys(c.completedSteps || {}).length > 0 ||
            (c.completedExercises?.length || 0) > 0 ||
            Object.keys(c.quizScores || {}).length > 0 ||
            Object.keys(c.notes || {}).length > 0 ||
            (c.bookmarks?.length || 0) > 0 ||
            Object.keys(c.capstoneMilestones || {}).length > 0 ||
            Object.keys(c.savedCode || {}).length > 0
        )
      : false;

    const hasPending =
      Boolean(pending) &&
      ((pending.awardedRefs?.length || 0) > 0 ||
        (pending.inventory?.length || 0) > 0 ||
        (pending.mistakes?.length || 0) > 0 ||
        (pending.stats?.streak_freezes || 0) > 0 ||
        Boolean(pending.dailyQuests?.chest_claimed));

    if (!hasCourses && !hasPending) return null;

    return {
      ...st,
      awardedRefs: Array.from(
        new Set([...(st?.awardedRefs || []), ...(pending?.awardedRefs || [])])
      ),
      inventory: Array.from(new Set([...(st?.inventory || []), ...(pending?.inventory || [])])),
      mistakes: [
        ...(st?.mistakes || []),
        ...(pending?.mistakes || []).filter(
          (pm) => !(st?.mistakes || []).some((m) => m.id === pm.id)
        ),
      ],
      activeCourseId: st?.activeCourseId || pending?.activeCourseId || 'js-30-days',
      dailyQuests: st?.dailyQuests || pending?.dailyQuests || null,
      stats: {
        ...pending?.stats,
        ...st?.stats,
      },
    };
  } catch {
    return null;
  }
}

export function clearGuestDraftStorage() {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {}
}

export async function fetchCloudSnapshot(userId) {
  if (!isCloudEnabled || !supabase || !userId) return null;
  const today = getTodayVnIso();
  const sinceDate = addDaysIso(today, -140);

  const [profRes, statsRes, progRes, questsRes, mistakesRes, invRes, achRes, xpRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_stats').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_course_progress').select('*').eq('user_id', userId),
      supabase.from('daily_quests').select('*').eq('user_id', userId).eq('quest_date', today).maybeSingle(),
      supabase.from('user_mistakes').select('*').eq('user_id', userId),
      supabase.from('user_inventory').select('item_code').eq('user_id', userId),
      supabase.from('user_achievements').select('*').eq('user_id', userId),
      supabase
        .from('xp_events')
        .select('event_date, xp_delta')
        .eq('user_id', userId)
        .gte('event_date', sinceDate)
        .order('event_date', { ascending: true }),
    ]);

  // Guard against network / RLS failures so local state is never wiped by empty fallbacks
  const results = [profRes, statsRes, progRes, questsRes, mistakesRes, invRes, achRes, xpRes];
  if (results.some((r) => r?.error)) {
    notifySyncStatus('offline');
    return null;
  }

  const activityLog = {};
  for (const row of xpRes.data || []) {
    const prev = activityLog[row.event_date] || { xp: 0, actions: 0 };
    activityLog[row.event_date] = {
      xp: prev.xp + (row.xp_delta || 0),
      actions: prev.actions + 1,
    };
  }

  return {
    profile: profRes.data ?? null,
    stats: statsRes.data ?? null,
    courseRows: progRes.data ?? [],
    dailyQuests: questsRes.data ?? null,
    mistakes: mistakesRes.data ?? [],
    inventory: (invRes.data ?? []).map((r) => r.item_code),
    achievements: achRes.data ?? [],
    activityLog,
  };
}

export async function pushCourseProgress(userId, courseId, bucket) {
  if (!isCloudEnabled || !supabase || !userId || !courseId) return;
  const payload = {
    user_id: userId,
    course_id: courseId,
    current_lesson_id: bucket.currentLessonId || null,
    completed_lessons: bucket.completedLessons || [],
    step_progress: bucket.stepProgress || {},
    completed_steps: bucket.completedSteps || {},
    completed_exercises: bucket.completedExercises || [],
    quiz_scores: bucket.quizScores || {},
    notes: bucket.notes || {},
    bookmarks: bucket.bookmarks || [],
    saved_code: bucket.savedCode || {},
    capstone_milestones: bucket.capstoneMilestones || {},
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('user_course_progress')
    .upsert(payload, { onConflict: 'user_id,course_id' });
  if (error) throw error;
}

/**
 * Debounces and serializes per-course cloud upserts with automatic backoff retry.
 */
export function queueCourseProgressSync(userId, courseId, bucket, delayMs = 700) {
  if (!isCloudEnabled || !supabase || !userId || !courseId) return;
  const key = `${userId}::${courseId}`;
  pendingPayloads.set(key, { userId, courseId, bucket });
  retryCounts.delete(key);
  notifySyncStatus('syncing');

  if (pendingTimers.has(key)) {
    clearTimeout(pendingTimers.get(key));
  }

  const timer = setTimeout(() => {
    pendingTimers.delete(key);
    dispatchQueuedSync(key);
  }, delayMs);
  pendingTimers.set(key, timer);
}

function dispatchQueuedSync(key) {
  const entry = pendingPayloads.get(key);
  if (!entry) return Promise.resolve();
  pendingPayloads.delete(key);

  const prevChain = inFlightChains.get(key) || Promise.resolve();
  inFlightKeys.add(key);

  const nextChain = prevChain
    .catch(() => {})
    .then(() => pushCourseProgress(entry.userId, entry.courseId, entry.bucket))
    .then(() => {
      retryCounts.delete(key);
      inFlightKeys.delete(key);
      if (inFlightKeys.size === 0) {
        inFlightChains.delete(key);
      }
      if (pendingTimers.size === 0 && pendingPayloads.size === 0 && inFlightKeys.size === 0) {
        notifySyncStatus('synced');
      }
    })
    .catch(() => {
      inFlightKeys.delete(key);
      // Keep latest payload & schedule exponential backoff retry up to 3 times
      if (!pendingPayloads.has(key)) {
        pendingPayloads.set(key, entry);
      }
      const attempt = (retryCounts.get(key) || 0) + 1;
      retryCounts.set(key, attempt);
      notifySyncStatus('offline');

      if (attempt <= 3 && !pendingTimers.has(key)) {
        const backoff = Math.min(15000, 1500 * Math.pow(2, attempt - 1));
        const t = setTimeout(() => {
          pendingTimers.delete(key);
          dispatchQueuedSync(key);
        }, backoff);
        pendingTimers.set(key, t);
      }
    });

  inFlightChains.set(key, nextChain);
  return nextChain;
}

export async function flushPendingSyncs() {
  for (const [key, timer] of pendingTimers.entries()) {
    clearTimeout(timer);
    pendingTimers.delete(key);
  }
  // Dispatch every payload, including ones that exhausted their retry timers.
  for (const key of Array.from(pendingPayloads.keys())) {
    retryCounts.delete(key);
    dispatchQueuedSync(key);
  }
  await Promise.allSettled(Array.from(inFlightChains.values()));
}

if (typeof window !== 'undefined') {
  const handleFlush = () => {
    if (document.visibilityState === 'hidden') {
      flushPendingSyncs();
    }
  };
  window.addEventListener('pagehide', () => flushPendingSyncs());
  window.addEventListener('online', () => flushPendingSyncs());
  document.addEventListener('visibilitychange', handleFlush);
}

function parseAwardedRef(key, fallbackCourseId = 'js-30-days') {
  const parts = String(key).split('::');
  let eventType = '';
  let courseId = fallbackCourseId || 'js-30-days';
  let refId = '';

  if (parts.length >= 3) {
    [eventType, courseId, ...refId] = parts;
    refId = refId.join('::');
  } else if (parts.length === 2) {
    [eventType, refId] = parts;
  }

  if (!eventType || !refId) return null;
  return { eventType, courseId: courseId || 'js-30-days', refId };
}

function isTerminalPurchaseError(message) {
  const msg = String(message || '').toLowerCase();
  return msg.includes('already owned') || msg.includes('maximum 2 streak freezes');
}

export async function mergeGuestIntoCloud(userId, guestState, cloudSnapshot) {
  if (!isCloudEnabled || !supabase || !userId || !guestState) return null;
  // Never write guest-only data over cloud progress when the cloud baseline is unknown.
  if (!cloudSnapshot) return null;

  const cloudByCourse = {};
  for (const row of cloudSnapshot?.courseRows || []) {
    cloudByCourse[row.course_id] = {
      currentLessonId: row.current_lesson_id,
      completedLessons: row.completed_lessons || [],
      stepProgress: row.step_progress || {},
      completedSteps: row.completed_steps || {},
      completedExercises: row.completed_exercises || [],
      quizScores: row.quiz_scores || {},
      notes: row.notes || {},
      bookmarks: row.bookmarks || [],
      savedCode: row.saved_code || {},
      capstoneMilestones: row.capstone_milestones || {},
    };
  }

  const guestCourseIds = Object.keys(guestState?.courses || {});

  for (const cid of guestCourseIds) {
    const merged = mergeCourseBuckets(cloudByCourse[cid], guestState?.courses?.[cid]);
    await pushCourseProgress(userId, cid, merged);
  }

  // Merge guest mistakes into cloud user_mistakes
  const guestMistakes = guestState?.mistakes || [];
  let pendingMistakes = [];
  if (guestMistakes.length > 0) {
    const rows = guestMistakes.map((m) => ({
      user_id: userId,
      course_id: m.course_id,
      lesson_id: m.lesson_id,
      question_id: m.question_id,
      question_snapshot: m.question_snapshot || {},
      correct_option_id: m.correct_option_id,
      last_wrong_option_id: m.last_wrong_option_id || '',
      stage: m.stage || 1,
      fail_count: m.fail_count || 1,
      next_review_date: m.next_review_date || getTodayVnIso(),
      mastered: Boolean(m.mastered),
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from('user_mistakes')
      .upsert(rows, { onConflict: 'user_id,course_id,question_id' });
    if (error) pendingMistakes = guestMistakes;
  }

  // Replay a bounded batch of guest awards (server rate limit: 60 events/minute).
  const allRefs = Array.from(new Set(guestState?.awardedRefs || [])).filter(
    (key) => !String(key).startsWith('daily_chest::')
  );
  const batch = allRefs.slice(0, MAX_REFS_PER_MERGE);
  let unprocessed = allRefs.slice(MAX_REFS_PER_MERGE);

  for (let i = 0; i < batch.length; i++) {
    const parsed = parseAwardedRef(batch[i], guestState?.activeCourseId);
    if (!parsed) continue;
    try {
      const { error } = await supabase.rpc('award_learning_event', {
        p_event_type: parsed.eventType,
        p_course_id: parsed.courseId,
        p_ref_id: parsed.refId,
      });
      if (error) {
        unprocessed = batch.slice(i).concat(unprocessed);
        break;
      }
    } catch {
      unprocessed = batch.slice(i).concat(unprocessed);
      break;
    }
  }

  const inventory = Array.isArray(guestState?.inventory) ? guestState.inventory : [];
  const freezes = Math.min(2, Number(guestState?.stats?.streak_freezes) || 0);
  let pendingInventory = [];
  let pendingFreezes = 0;
  let pendingQuests = null;

  if (unprocessed.length === 0) {
    for (const code of inventory) {
      if (!code || code === 'streak_freeze') continue;
      try {
        const { error } = await supabase.rpc('purchase_shop_item', { p_item_code: code });
        if (error && !isTerminalPurchaseError(error.message)) pendingInventory.push(code);
      } catch {
        pendingInventory.push(code);
      }
    }

    for (let i = 0; i < freezes; i++) {
      try {
        const { error } = await supabase.rpc('purchase_shop_item', { p_item_code: 'streak_freeze' });
        if (error) {
          if (!isTerminalPurchaseError(error.message)) pendingFreezes = freezes - i;
          break;
        }
      } catch {
        pendingFreezes = freezes - i;
        break;
      }
    }

    const gq = guestState?.dailyQuests;
    if (
      gq?.chest_claimed &&
      gq.quest_date === getTodayVnIso() &&
      !cloudSnapshot?.dailyQuests?.chest_claimed
    ) {
      try {
        const { error } = await supabase.rpc('claim_daily_chest');
        if (error) {
          const msg = String(error.message || '').toLowerCase();
          const terminal = msg.includes('already claimed') || msg.includes('criteria');
          if (!terminal) pendingQuests = gq;
        }
      } catch {
        pendingQuests = gq;
      }
    }
  } else {
    pendingInventory = inventory.filter((code) => code && code !== 'streak_freeze');
    pendingFreezes = freezes;
    pendingQuests = guestState?.dailyQuests?.chest_claimed ? guestState.dailyQuests : null;
  }

  const hasPending =
    unprocessed.length > 0 ||
    pendingInventory.length > 0 ||
    pendingFreezes > 0 ||
    Boolean(pendingQuests) ||
    pendingMistakes.length > 0;

  if (hasPending) {
    writePendingGuestState({
      awardedRefs: unprocessed,
      inventory: pendingInventory,
      stats: { streak_freezes: pendingFreezes },
      activeCourseId: guestState.activeCourseId || 'js-30-days',
      dailyQuests: pendingQuests,
      mistakes: pendingMistakes,
    });
  } else {
    clearPendingGuestState();
  }

  clearGuestDraftStorage();
  return fetchCloudSnapshot(userId);
}

export async function syncMistakeReviewToCloud(userId, mistake) {
  if (!isCloudEnabled || !supabase || !userId || !mistake) return;
  const payload = {
    user_id: userId,
    course_id: mistake.course_id,
    lesson_id: mistake.lesson_id,
    question_id: mistake.question_id,
    question_snapshot: mistake.question_snapshot || {},
    correct_option_id: mistake.correct_option_id || '',
    last_wrong_option_id: mistake.last_wrong_option_id || '',
    stage: mistake.stage,
    fail_count: mistake.fail_count,
    next_review_date: mistake.next_review_date,
    mastered: mistake.mastered,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('user_mistakes')
    .upsert(payload, { onConflict: 'user_id,course_id,question_id' });
  if (error) throw error;
}
