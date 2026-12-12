import { isCloudEnabled, supabase } from '../config/supabase.js';
import { getTodayVnIso, GUEST_STORAGE_KEY, mergeCourseBuckets } from '../utils/backupBridge.js';

export function readUnmergedGuestState() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const st = parsed?.state;
    if (!st) return null;
    const hasCourses = Object.values(st.courses || {}).some(
      (c) =>
        (c.completedLessons?.length || 0) > 0 ||
        Object.keys(c.completedSteps || {}).length > 0 ||
        (c.completedExercises?.length || 0) > 0 ||
        Object.keys(c.notes || {}).length > 0 ||
        (c.bookmarks?.length || 0) > 0
    );
    return hasCourses ? st : null;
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

  const [profRes, statsRes, progRes, questsRes, mistakesRes, invRes, achRes, xpRes] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_stats').select('*').eq('user_id', userId).maybeSingle(),
      supabase.from('user_course_progress').select('*').eq('user_id', userId),
      supabase.from('daily_quests').select('*').eq('user_id', userId).eq('quest_date', today).maybeSingle(),
      supabase.from('user_mistakes').select('*').eq('user_id', userId),
      supabase.from('user_inventory').select('item_code').eq('user_id', userId),
      supabase.from('user_achievements').select('*').eq('user_id', userId),
      supabase.from('xp_events').select('event_date, xp_delta').eq('user_id', userId),
    ]);

  const activityLog = {};
  for (const row of xpRes.data || []) {
    const prev = activityLog[row.event_date] || { xp: 0, actions: 0 };
    activityLog[row.event_date] = {
      xp: prev.xp + (row.xp_delta || 0),
      actions: prev.actions + 1,
    };
  }

  return {
    profile: profRes.data || null,
    stats: statsRes.data || null,
    courseRows: progRes.data || [],
    dailyQuests: questsRes.data || null,
    mistakes: mistakesRes.data || [],
    inventory: (invRes.data || []).map((r) => r.item_code),
    achievements: achRes.data || [],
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

export async function mergeGuestIntoCloud(userId, guestState, cloudSnapshot) {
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

  const allCourseIds = new Set([
    ...Object.keys(cloudByCourse),
    ...Object.keys(guestState?.courses || {}),
  ]);

  for (const cid of allCourseIds) {
    const merged = mergeCourseBuckets(cloudByCourse[cid], guestState?.courses?.[cid]);
    await pushCourseProgress(userId, cid, merged);
  }

  // Replay up to 50 guest awarded refs through server-authoritative RPC
  const refs = (guestState?.awardedRefs || []).slice(0, 50);
  for (const key of refs) {
    const [eventType, refId] = key.split('::');
    if (eventType && refId && eventType !== 'daily_chest') {
      await supabase.rpc('award_learning_event', {
        p_event_type: eventType,
        p_course_id: 'js-30-days',
        p_ref_id: refId,
      });
    }
  }

  clearGuestDraftStorage();
  return fetchCloudSnapshot(userId);
}

export async function syncMistakeReviewToCloud(userId, mistake) {
  if (!isCloudEnabled || !supabase || !userId) return;
  const { error } = await supabase
    .from('user_mistakes')
    .update({
      stage: mistake.stage,
      fail_count: mistake.fail_count,
      next_review_date: mistake.next_review_date,
      mastered: mistake.mastered,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('course_id', mistake.course_id)
    .eq('question_id', mistake.question_id);
  if (error) throw error;
}
