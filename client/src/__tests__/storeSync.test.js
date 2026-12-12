import { describe, expect, it, beforeEach, vi } from 'vitest';

const mockFrom = vi.fn();

vi.mock('../config/supabase.js', () => ({
  isCloudEnabled: true,
  supabase: {
    from: (...args) => mockFrom(...args),
    rpc: vi.fn().mockResolvedValue({ data: null, error: null }),
  },
}));

function makeMockQuery(result) {
  const q = Object.assign(Promise.resolve(result), {
    select: () => q,
    eq: () => q,
    gte: () => q,
    order: () => Promise.resolve(result),
    maybeSingle: () => Promise.resolve(result),
  });
  return q;
}

describe('store namespace isolation, cloud error safety & RPC reconciliation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('isolates guest RAM state from authenticated user namespace on switchNamespace', async () => {
    const { useLearningStore } = await import('../store/useLearningStore.js');

    useLearningStore.getState().switchNamespace(null, null);
    useLearningStore.getState().toggleLessonCompleted('python-basics', 'py-01-setup-pip');
    useLearningStore.getState().awardLocalEvent('lesson_complete', 'python-basics:py-01-setup-pip', 'python-basics');

    expect(useLearningStore.getState().courses['python-basics'].completedLessons).toEqual(['py-01-setup-pip']);
    expect(useLearningStore.getState().awardedRefs).toContain(
      'lesson_complete::python-basics::python-basics:py-01-setup-pip'
    );

    // Switch to User A (empty cache) -> guest RAM state must NOT leak into User A!
    useLearningStore.getState().switchNamespace('user-a', null);
    expect(useLearningStore.getState().courses).toEqual({});
    expect(useLearningStore.getState().stats.xp).toBe(0);

    // Switch back to Guest -> guest progress is still preserved
    useLearningStore.getState().switchNamespace(null, 'user-a');
    expect(useLearningStore.getState().courses['python-basics'].completedLessons).toEqual(['py-01-setup-pip']);
  });

  it('merges cloud rows with local cache and ignores null snapshots', async () => {
    const { useLearningStore } = await import('../store/useLearningStore.js');

    useLearningStore.getState().resetAllLocalProgress();
    useLearningStore.getState().toggleLessonCompleted('js-30-days', 'day-01');
    useLearningStore.getState().recordMistakes('js-30-days', 'day-01', [
      { question_id: 'q1', correct_option_id: 'a', wrong_option_id: 'b', question_snapshot: {} },
    ]);

    // Null snapshot (e.g. network/RLS error) must NOT wipe local progress
    useLearningStore.getState().hydrateFromCloudSnapshot(null);
    expect(useLearningStore.getState().courses['js-30-days'].completedLessons).toEqual(['day-01']);
    expect(useLearningStore.getState().mistakes).toHaveLength(1);

    // Cloud rows are merged with the local namespace cache (unsynced offline progress is preserved)
    useLearningStore.getState().hydrateFromCloudSnapshot({
      profile: { active_title: 'title_js_ninja', preferred_lang: 'en' },
      stats: { xp: 100, credits: 20, level: 2 },
      courseRows: [
        {
          course_id: 'system-design',
          current_lesson_id: 'sd-01-key-characteristics',
          completed_lessons: ['sd-01-key-characteristics'],
        },
      ],
      dailyQuests: null,
      mistakes: [],
      inventory: ['title_js_ninja'],
      achievements: [],
      activityLog: {},
    });

    expect(useLearningStore.getState().courses['js-30-days'].completedLessons).toEqual(['day-01']);
    expect(useLearningStore.getState().courses['system-design'].completedLessons).toEqual([
      'sd-01-key-characteristics',
    ]);
    expect(useLearningStore.getState().activeTitle).toBe('title_js_ninja');
  });

  it('reconciles XP monotonically and applies server purchases cleanly', async () => {
    const { useLearningStore } = await import('../store/useLearningStore.js');

    useLearningStore.getState().resetAllLocalProgress();
    useLearningStore.getState().reconcileServerStats({ xp: 150, credits: 50, level: 2 });
    // Out-of-order older RPC response returning xp=80 must NOT regress XP
    useLearningStore.getState().reconcileServerStats({ xp: 80, credits: 30, level: 1 });
    expect(useLearningStore.getState().stats.xp).toBe(150);

    // Server purchase deducts exact credits and unlocks item even if local cache differed
    useLearningStore.getState().applyServerPurchase({
      credits: 10,
      streak_freezes: 1,
      item_code: 'streak_freeze',
    });
    expect(useLearningStore.getState().stats.credits).toBe(10);
    expect(useLearningStore.getState().stats.streak_freezes).toBe(1);

    // A stale award response started before the purchase must not restore old credits
    const purchaseVersion = useLearningStore.getState().purchaseVersion;
    useLearningStore.getState().reconcileServerStats(
      { xp: 200, credits: 99, level: 3 },
      { creditsGuard: purchaseVersion - 1 }
    );
    expect(useLearningStore.getState().stats.credits).toBe(10);

    useLearningStore.getState().reconcileServerStats(
      { xp: 200, credits: 99, level: 3 },
      { creditsGuard: purchaseVersion }
    );
    expect(useLearningStore.getState().stats.credits).toBe(99);

    useLearningStore.getState().markDailyChestClaimedFromServer({ xp: 210, credits: 35, level: 2 });
    expect(useLearningStore.getState().dailyQuests.chest_claimed).toBe(true);
    expect(useLearningStore.getState().stats.xp).toBe(210);
  });

  it('returns null from fetchCloudSnapshot when any Supabase query errors', async () => {
    const { fetchCloudSnapshot } = await import('../services/syncService.js');

    mockFrom.mockImplementation((table) =>
      table === 'user_mistakes'
        ? makeMockQuery({ data: null, error: { message: 'RLS denied' } })
        : makeMockQuery({ data: [], error: null })
    );

    const snap = await fetchCloudSnapshot('user-1');
    expect(snap).toBeNull();
  });
});
