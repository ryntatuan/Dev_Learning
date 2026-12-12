import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { computeLevelFromXp, REWARD_SCHEDULE, SHOP_ITEMS } from '../config/gamificationRules.js';
import {
  addDaysIso,
  clearUserLocalCache,
  getStorageKeyForUser,
  getTodayVnIso,
  GUEST_STORAGE_KEY,
  mergeCourseBuckets,
  parseAndConvertBackup,
} from '../utils/backupBridge.js';

let activeStorageKey = GUEST_STORAGE_KEY;

const dynamicStorage = {
  getItem: () => localStorage.getItem(activeStorageKey),
  setItem: (_name, value) => localStorage.setItem(activeStorageKey, value),
  removeItem: () => localStorage.removeItem(activeStorageKey),
};

const EMPTY_COURSE_PROGRESS = {
  currentLessonId: null,
  completedLessons: [],
  stepProgress: {},
  completedSteps: {},
  completedExercises: [],
  quizScores: {},
  notes: {},
  bookmarks: [],
  savedCode: {},
  capstoneMilestones: {},
};

const DEFAULT_STATS = {
  xp: 0,
  credits: 0,
  level: 1,
  league_tier: 'bronze',
  current_streak: 0,
  longest_streak: 0,
  streak_freezes: 0,
  last_active_date: null,
};

function getCourseBucket(coursesMap, courseId) {
  return {
    ...EMPTY_COURSE_PROGRESS,
    ...coursesMap?.[courseId],
  };
}

function getDefaultQuests(todayIso) {
  return {
    quest_date: todayIso,
    steps_done: 0,
    challenges_done: 0,
    quizzes_done: 0,
    chest_claimed: false,
  };
}

export const useLearningStore = create(
  persist(
    (set, get) => ({
      version: 2,
      theme: 'dark',
      sidebarCollapsed: false,
      viewMode: 'step',
      uiLang: 'en', // 'en' | 'vi'
      preferredLang: 'en', // 'en' | 'vi' | 'bilingual'
      activeCourseId: 'js-30-days',
      courses: {},
      stats: { ...DEFAULT_STATS },
      dailyQuests: getDefaultQuests(getTodayVnIso()),
      awardedRefs: [], // local idempotency keys
      mistakes: [], // [{ id, course_id, lesson_id, question_id, question_snapshot, correct_option_id, last_wrong_option_id, stage, fail_count, next_review_date, mastered }]
      inventory: [], // ['title_js_ninja']
      achievements: [], // [{ badge_code, unlocked_at, metadata }]
      activityLog: {}, // { '2026-12-12': { xp: 35, actions: 3 } }
      activeTitle: 'apprentice',
      syncStatus: 'idle', // 'idle' | 'syncing' | 'synced' | 'offline'
      purchaseVersion: 0,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleSidebarCollapsed: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setViewMode: (viewMode) => set({ viewMode }),
      setUiLang: (uiLang) =>
        set((state) => ({
          uiLang,
          preferredLang: state.preferredLang === 'bilingual' ? 'bilingual' : uiLang,
        })),
      setPreferredLang: (preferredLang) =>
        set((state) => ({
          preferredLang,
          uiLang: preferredLang === 'en' || preferredLang === 'vi' ? preferredLang : state.uiLang,
        })),
      setActiveCourseId: (activeCourseId) => set({ activeCourseId }),
      setSyncStatus: (syncStatus) => set({ syncStatus }),
      setActiveTitle: (activeTitle) => set({ activeTitle }),

      setCurrentLesson: (courseId, lessonId) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          return {
            activeCourseId: courseId,
            courses: {
              ...state.courses,
              [courseId]: { ...cur, currentLessonId: lessonId },
            },
          };
        }),

      markStepVisited: (courseId, lessonId, stepId) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const prevSteps = cur.completedSteps[lessonId] || [];
          const nextSteps = prevSteps.includes(stepId) ? prevSteps : [...prevSteps, stepId];
          return {
            courses: {
              ...state.courses,
              [courseId]: {
                ...cur,
                stepProgress: { ...cur.stepProgress, [lessonId]: stepId },
                completedSteps: { ...cur.completedSteps, [lessonId]: nextSteps },
              },
            },
          };
        }),

      toggleLessonCompleted: (courseId, lessonId) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const exists = cur.completedLessons.includes(lessonId);
          const completedLessons = exists
            ? cur.completedLessons.filter((id) => id !== lessonId)
            : [...cur.completedLessons, lessonId];
          return {
            courses: {
              ...state.courses,
              [courseId]: { ...cur, completedLessons },
            },
          };
        }),

      toggleBookmark: (courseId, { lessonId, stepId, label }) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const exists = cur.bookmarks.some((b) => b.lessonId === lessonId && b.stepId === stepId);
          const bookmarks = exists
            ? cur.bookmarks.filter((b) => !(b.lessonId === lessonId && b.stepId === stepId))
            : [...cur.bookmarks, { lessonId, stepId, label, createdAt: new Date().toISOString() }];
          return {
            courses: {
              ...state.courses,
              [courseId]: { ...cur, bookmarks },
            },
          };
        }),

      saveNote: (courseId, lessonId, text) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          return {
            courses: {
              ...state.courses,
              [courseId]: {
                ...cur,
                notes: {
                  ...cur.notes,
                  [lessonId]: { text, updatedAt: new Date().toISOString() },
                },
              },
            },
          };
        }),

      saveCode: (courseId, contextKey, codeOrObj) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          return {
            courses: {
              ...state.courses,
              [courseId]: {
                ...cur,
                savedCode: {
                  ...cur.savedCode,
                  [contextKey]: { code: codeOrObj, updatedAt: new Date().toISOString() },
                },
              },
            },
          };
        }),

      clearSavedCode: (courseId, contextKey) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const nextSaved = { ...cur.savedCode };
          delete nextSaved[contextKey];
          return {
            courses: {
              ...state.courses,
              [courseId]: { ...cur, savedCode: nextSaved },
            },
          };
        }),

      markExerciseSolved: (courseId, challengeId, solved = true) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const exists = cur.completedExercises.includes(challengeId);
          const completedExercises = solved
            ? (exists ? cur.completedExercises : [...cur.completedExercises, challengeId])
            : cur.completedExercises.filter((id) => id !== challengeId);
          return {
            courses: {
              ...state.courses,
              [courseId]: { ...cur, completedExercises },
            },
          };
        }),

      saveQuizScore: (courseId, lessonId, score, total) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          const prev = cur.quizScores[lessonId];
          const bestScore = prev ? Math.max(prev.bestScore ?? 0, score) : score;
          return {
            courses: {
              ...state.courses,
              [courseId]: {
                ...cur,
                quizScores: {
                  ...cur.quizScores,
                  [lessonId]: { bestScore, lastScore: score, total, updatedAt: new Date().toISOString() },
                },
              },
            },
          };
        }),

      toggleCapstoneMilestone: (courseId, milestoneId, done) =>
        set((state) => {
          const cur = getCourseBucket(state.courses, courseId);
          return {
            courses: {
              ...state.courses,
              [courseId]: {
                ...cur,
                capstoneMilestones: { ...cur.capstoneMilestones, [milestoneId]: Boolean(done) },
              },
            },
          };
        }),

      // Local Guest Gamification (mirrors server RPC semantics when offline/guest)
      awardLocalEvent: (eventType, refId, courseId = null) => {
        const reward = REWARD_SCHEDULE[eventType];
        if (!reward) return { awarded: false };
        const state = get();
        const cid = courseId || state.activeCourseId || 'js-30-days';
        const eventKey = `${eventType}::${cid}::${refId}`;
        if (state.awardedRefs.includes(eventKey) || state.awardedRefs.includes(`${eventType}::${refId}`)) {
          return { awarded: false, stats: state.stats };
        }

        const today = getTodayVnIso();
        const yesterday = addDaysIso(today, -1);
        const twoDaysAgo = addDaysIso(today, -2);
        const s = state.stats;

        let newStreak = s.current_streak;
        let newFreezes = s.streak_freezes;
        if (s.last_active_date === today) newStreak = Math.max(s.current_streak, 1);
        else if (s.last_active_date === yesterday) newStreak = s.current_streak + 1;
        else if (s.last_active_date === twoDaysAgo && s.streak_freezes > 0) {
          newFreezes -= 1;
          newStreak = s.current_streak + 1;
        } else newStreak = 1;

        const newXp = s.xp + reward.xp;
        const newCredits = s.credits + reward.credits;
        const newLevel = computeLevelFromXp(newXp);
        const nextStats = {
          ...s,
          xp: newXp,
          credits: newCredits,
          level: newLevel,
          current_streak: newStreak,
          longest_streak: Math.max(s.longest_streak, newStreak),
          streak_freezes: newFreezes,
          last_active_date: today,
        };

        const curQuests =
          state.dailyQuests?.quest_date === today ? state.dailyQuests : getDefaultQuests(today);
        const nextQuests = {
          ...curQuests,
          steps_done: curQuests.steps_done + (eventType === 'step_read' ? 1 : 0),
          challenges_done: curQuests.challenges_done + (eventType === 'challenge_pass' ? 1 : 0),
          quizzes_done: curQuests.quizzes_done + (eventType === 'quiz_pass' ? 1 : 0),
        };

        const prevDayLog = state.activityLog?.[today] || { xp: 0, actions: 0 };
        const nextActivity = {
          ...state.activityLog,
          [today]: { xp: prevDayLog.xp + reward.xp, actions: prevDayLog.actions + 1 },
        };

        const nextAchievements = [...state.achievements];
        const grantBadge = (code) => {
          if (!nextAchievements.some((a) => a.badge_code === code)) {
            nextAchievements.push({ badge_code: code, unlocked_at: new Date().toISOString(), metadata: {} });
          }
        };
        if (eventType === 'lesson_complete') grantBadge('first_lesson');
        if (newStreak >= 7) grantBadge('streak_7');
        if (Object.keys(state.courses).length >= 2) grantBadge('polyglot_2');

        set({
          stats: nextStats,
          dailyQuests: nextQuests,
          awardedRefs: [...state.awardedRefs, eventKey],
          activityLog: nextActivity,
          achievements: nextAchievements,
        });

        return { awarded: true, stats: nextStats };
      },

      claimLocalDailyChest: () => {
        const state = get();
        const today = getTodayVnIso();
        const q = state.dailyQuests?.quest_date === today ? state.dailyQuests : getDefaultQuests(today);
        if (q.chest_claimed || q.steps_done < 3 || (q.challenges_done < 1 && q.quizzes_done < 1)) {
          return false;
        }
        const chestReward = REWARD_SCHEDULE.daily_chest;
        const newXp = state.stats.xp + chestReward.xp;
        const prevLog = state.activityLog?.[today] || { xp: 0, actions: 0 };
        set({
          dailyQuests: { ...q, chest_claimed: true },
          stats: {
            ...state.stats,
            xp: newXp,
            credits: state.stats.credits + chestReward.credits,
            level: computeLevelFromXp(newXp),
          },
          activityLog: {
            ...state.activityLog,
            [today]: { xp: prevLog.xp + chestReward.xp, actions: prevLog.actions + 1 },
          },
        });
        return true;
      },

      reconcileServerStats: (serverStats, { exactCredits = false, creditsGuard = null } = {}) => {
        if (!serverStats || typeof serverStats !== 'object') return;
        set((state) => {
          const creditsAreFresh =
            creditsGuard === null || creditsGuard === (state.purchaseVersion || 0);
          return {
            stats: {
              ...state.stats,
              xp:
                serverStats.xp !== undefined
                  ? Math.max(state.stats.xp, serverStats.xp)
                  : state.stats.xp,
              credits:
                serverStats.credits !== undefined && creditsAreFresh
                  ? exactCredits
                    ? serverStats.credits
                    : Math.max(state.stats.credits, serverStats.credits)
                  : state.stats.credits,
              level:
                serverStats.level !== undefined
                  ? Math.max(state.stats.level, serverStats.level)
                  : state.stats.level,
              current_streak: serverStats.current_streak ?? state.stats.current_streak,
              streak_freezes: serverStats.streak_freezes ?? state.stats.streak_freezes,
            },
          };
        });
      },

      applyServerPurchase: ({ credits, streak_freezes, item_code }) => {
        set((state) => ({
          purchaseVersion: (state.purchaseVersion || 0) + 1,
          stats: {
            ...state.stats,
            credits: credits ?? state.stats.credits,
            streak_freezes: streak_freezes ?? state.stats.streak_freezes,
          },
          inventory:
            item_code && item_code !== 'streak_freeze' && !state.inventory.includes(item_code)
              ? [...state.inventory, item_code]
              : state.inventory,
        }));
      },

      markDailyChestClaimedFromServer: (serverStats) => {
        const today = getTodayVnIso();
        set((state) => {
          const q = state.dailyQuests?.quest_date === today ? state.dailyQuests : getDefaultQuests(today);
          return {
            dailyQuests: { ...q, chest_claimed: true },
            stats: serverStats
              ? {
                  ...state.stats,
                  xp: Math.max(state.stats.xp, serverStats.xp ?? state.stats.xp),
                  credits: Math.max(state.stats.credits, serverStats.credits ?? state.stats.credits),
                  level: Math.max(state.stats.level, serverStats.level ?? state.stats.level),
                }
              : state.stats,
          };
        });
      },

      purchaseLocalItem: (itemCode) => {
        const item = SHOP_ITEMS.find((i) => i.code === itemCode);
        if (!item) return { ok: false, error: 'Item not found.' };
        const state = get();
        if (state.stats.credits < item.price) return { ok: false, error: 'Not enough Credits.' };

        if (item.code === 'streak_freeze') {
          if (state.stats.streak_freezes >= 2) return { ok: false, error: 'Max 2 Streak Freezes held.' };
          set({
            stats: {
              ...state.stats,
              credits: state.stats.credits - item.price,
              streak_freezes: state.stats.streak_freezes + 1,
            },
          });
          return { ok: true };
        }

        if (state.inventory.includes(item.code)) return { ok: false, error: 'You already own this title.' };
        set({
          stats: { ...state.stats, credits: state.stats.credits - item.price },
          inventory: [...state.inventory, item.code],
        });
        return { ok: true };
      },

      recordMistakes: (courseId, lessonId, wrongList) =>
        set((state) => {
          const today = getTodayVnIso();
          const tomorrow = addDaysIso(today, 1);
          const list = [...state.mistakes];

          for (const w of wrongList || []) {
            const idx = list.findIndex(
              (m) => m.course_id === courseId && m.question_id === w.question_id
            );
            if (idx === -1) {
              list.push({
                id: `${courseId}:${w.question_id}`,
                course_id: courseId,
                lesson_id: lessonId,
                question_id: w.question_id,
                question_snapshot: w.question_snapshot,
                correct_option_id: w.correct_option_id,
                last_wrong_option_id: w.wrong_option_id,
                stage: 1,
                fail_count: 1,
                next_review_date: tomorrow,
                mastered: false,
              });
            } else {
              list[idx] = {
                ...list[idx],
                last_wrong_option_id: w.wrong_option_id,
                stage: 1,
                fail_count: (list[idx].fail_count || 1) + 1,
                next_review_date: tomorrow,
                mastered: false,
              };
            }
          }
          return { mistakes: list };
        }),

      reviewMistakeLocal: (questionKey, isCorrect) =>
        set((state) => {
          const today = getTodayVnIso();
          const INTERVALS = { 1: 3, 2: 7, 3: 14 };
          const nextList = state.mistakes.map((m) => {
            if (m.id !== questionKey && m.question_id !== questionKey) return m;
            if (!isCorrect) {
              return {
                ...m,
                stage: 1,
                fail_count: (m.fail_count || 1) + 1,
                next_review_date: addDaysIso(today, 1),
                mastered: false,
              };
            }
            const nextStage = (m.stage || 1) + 1;
            if (nextStage >= 5) {
              return { ...m, stage: 5, mastered: true, next_review_date: today };
            }
            const days = INTERVALS[m.stage] || 14;
            return { ...m, stage: nextStage, next_review_date: addDaysIso(today, days), mastered: false };
          });
          return { mistakes: nextList };
        }),

      importBackupState: (rawJson) => {
        const converted = parseAndConvertBackup(rawJson);
        set((state) => {
          const mergedCourses = { ...state.courses };
          for (const [cid, bucket] of Object.entries(converted.courses || {})) {
            mergedCourses[cid] = mergeCourseBuckets(mergedCourses[cid], bucket);
          }
          return {
            theme: converted.theme || state.theme,
            activeCourseId: converted.activeCourseId || state.activeCourseId,
            courses: mergedCourses,
            mistakes: converted.mistakes || state.mistakes,
            inventory: Array.from(new Set([...(state.inventory || []), ...(converted.inventory || [])])),
            achievements: converted.achievements?.length ? converted.achievements : state.achievements,
          };
        });
      },

      hydrateFromCloudSnapshot: (snapshot) => {
        if (!snapshot) return;
        const {
          profile,
          stats,
          courseRows,
          dailyQuests,
          mistakes,
          inventory,
          achievements,
          activityLog,
        } = snapshot;
        set((state) => {
          // Merge cloud rows with the current namespace cache so offline progress is not lost.
          const nextCourses = { ...state.courses };
          for (const row of courseRows || []) {
            const cloudBucket = {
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
            nextCourses[row.course_id] = mergeCourseBuckets(
              nextCourses[row.course_id],
              cloudBucket
            );
          }
          return {
            activeTitle: profile?.active_title ?? state.activeTitle,
            preferredLang: profile?.preferred_lang ?? state.preferredLang,
            stats: stats ? { ...DEFAULT_STATS, ...stats } : state.stats,
            courses: nextCourses,
            dailyQuests: dailyQuests ?? state.dailyQuests,
            mistakes: mistakes ?? state.mistakes,
            inventory: inventory ?? state.inventory,
            achievements: achievements ?? state.achievements,
            activityLog: activityLog ?? state.activityLog,
            syncStatus: 'synced',
          };
        });
      },

      resetAllLocalProgress: () =>
        set({
          courses: {},
          stats: { ...DEFAULT_STATS },
          dailyQuests: getDefaultQuests(getTodayVnIso()),
          awardedRefs: [],
          mistakes: [],
          inventory: [],
          achievements: [],
          activityLog: {},
          activeTitle: 'apprentice',
          syncStatus: 'idle',
        }),

      switchNamespace: (userId, previousUserId = null) => {
        if (previousUserId && previousUserId !== userId) {
          clearUserLocalCache(previousUserId);
        }
        const nextKey = getStorageKeyForUser(userId);
        activeStorageKey = nextKey;

        const raw = localStorage.getItem(nextKey);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            if (parsed?.state) {
              set({
                courses: {},
                stats: { ...DEFAULT_STATS },
                dailyQuests: getDefaultQuests(getTodayVnIso()),
                awardedRefs: [],
                mistakes: [],
                inventory: [],
                achievements: [],
                activityLog: {},
                activeTitle: 'apprentice',
                ...parsed.state,
              });
              return;
            }
          } catch {}
        }
        get().resetAllLocalProgress();
      },
    }),
    {
      name: GUEST_STORAGE_KEY,
      storage: createJSONStorage(() => dynamicStorage),
    }
  )
);
