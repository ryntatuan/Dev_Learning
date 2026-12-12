import { isCloudEnabled, supabase } from '../config/supabase.js';
import { getTodayVnIso } from '../utils/backupBridge.js';

export async function rpcAwardLearningEvent(eventType, courseId, refId) {
  if (!isCloudEnabled || !supabase) return null;
  const { data, error } = await supabase.rpc('award_learning_event', {
    p_event_type: eventType,
    p_course_id: courseId || null,
    p_ref_id: refId,
  });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function rpcClaimDailyChest() {
  if (!isCloudEnabled || !supabase) return null;
  const { data, error } = await supabase.rpc('claim_daily_chest');
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function rpcPurchaseShopItem(itemCode) {
  if (!isCloudEnabled || !supabase) return null;
  const { data, error } = await supabase.rpc('purchase_shop_item', {
    p_item_code: itemCode,
  });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function rpcSubmitQuizAttempt(courseId, lessonId, correct, total, wrongList) {
  if (!isCloudEnabled || !supabase) return null;
  const { data, error } = await supabase.rpc('submit_quiz_attempt', {
    p_course_id: courseId,
    p_lesson_id: lessonId,
    p_correct: correct,
    p_total: total,
    p_mistakes: wrongList || [],
  });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function fetchWeeklyLeaderboard(tier = 'bronze') {
  if (!isCloudEnabled || !supabase) return { weekKey: null, rows: [] };
  const todayVn = getTodayVnIso();
  const { data: weeks } = await supabase
    .from('league_weeks')
    .select('week_key')
    .order('week_key', { ascending: false })
    .limit(1);

  const weekKey = weeks?.[0]?.week_key;
  if (!weekKey) return { weekKey: todayVn.slice(0, 4), rows: [] };

  const { data, error } = await supabase
    .from('weekly_leaderboard')
    .select('*')
    .eq('week_key', weekKey)
    .eq('tier', tier)
    .order('weekly_xp', { ascending: false })
    .order('updated_at', { ascending: true })
    .limit(30);

  if (error) throw error;
  return { weekKey, rows: data || [] };
}

export async function updateProfileDisplay({ displayName, activeTitle, preferredLang }) {
  if (!isCloudEnabled || !supabase) return null;
  const { data: userRes } = await supabase.auth.getUser();
  const uid = userRes?.user?.id;
  if (!uid) return null;

  const patch = {};
  if (displayName !== undefined) patch.display_name = displayName;
  if (activeTitle !== undefined) patch.active_title = activeTitle;
  if (preferredLang !== undefined) patch.preferred_lang = preferredLang;

  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', uid)
    .select()
    .single();
  if (error) throw error;
  return data;
}
