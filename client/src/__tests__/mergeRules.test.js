import { describe, expect, it, beforeEach } from 'vitest';
import {
  GUEST_STORAGE_KEY,
  clearUserLocalCache,
  getStorageKeyForUser,
  mergeCourseBuckets,
  parseAndConvertBackup,
} from '../utils/backupBridge.js';

describe('backupBridge merge matrix & namespace isolation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('merges completed arrays as union, quizScores as max, and notes/code by latest updatedAt', () => {
    const base = {
      currentLessonId: 'day-01',
      completedLessons: ['day-01', 'day-02'],
      completedExercises: ['ch-01'],
      completedSteps: { 'day-01': ['day-01--s1'] },
      quizScores: {
        'day-01': { bestScore: 3, total: 3, updatedAt: '2026-01-01T10:00:00.000Z' },
        'day-02': { bestScore: 1, total: 3, updatedAt: '2026-01-01T10:00:00.000Z' },
      },
      notes: {
        'day-01': { text: 'Newer base note', updatedAt: '2026-01-05T12:00:00.000Z' },
        'day-02': { text: 'Older base note', updatedAt: '2026-01-01T09:00:00.000Z' },
      },
      bookmarks: [{ lessonId: 'day-01', stepId: 'day-01--s1', label: 'Intro' }],
      savedCode: {
        'ch-01': { code: 'const a = 1;', updatedAt: '2026-01-01T08:00:00.000Z' },
      },
      capstoneMilestones: { m1: true, m2: false },
    };

    const incoming = {
      currentLessonId: 'day-03',
      completedLessons: ['day-02', 'day-03'],
      completedExercises: ['ch-02'],
      completedSteps: { 'day-01': ['day-01--s2'], 'day-03': ['day-03--s1'] },
      quizScores: {
        'day-01': { bestScore: 2, total: 3, updatedAt: '2026-01-02T10:00:00.000Z' },
        'day-02': { bestScore: 3, total: 3, updatedAt: '2026-01-02T10:00:00.000Z' },
      },
      notes: {
        'day-01': { text: 'Stale incoming note', updatedAt: '2026-01-02T12:00:00.000Z' },
        'day-02': { text: 'Updated incoming note', updatedAt: '2026-01-06T09:00:00.000Z' },
      },
      bookmarks: [
        { lessonId: 'day-01', stepId: 'day-01--s1', label: 'Intro' },
        { lessonId: 'day-03', stepId: 'day-03--s1', label: 'Arrays' },
      ],
      savedCode: {
        'ch-01': { code: 'const a = 42;', updatedAt: '2026-01-03T08:00:00.000Z' },
      },
      capstoneMilestones: { m1: false, m2: true },
    };

    const merged = mergeCourseBuckets(base, incoming);

    expect(merged.completedLessons).toEqual(['day-01', 'day-02', 'day-03']);
    expect(merged.completedExercises).toEqual(['ch-01', 'ch-02']);
    expect(merged.completedSteps['day-01']).toEqual(['day-01--s1', 'day-01--s2']);
    expect(merged.completedSteps['day-03']).toEqual(['day-03--s1']);
    expect(merged.quizScores['day-01'].bestScore).toBe(3);
    expect(merged.quizScores['day-02'].bestScore).toBe(3);
    expect(merged.notes['day-01'].text).toBe('Newer base note');
    expect(merged.notes['day-02'].text).toBe('Updated incoming note');
    expect(merged.savedCode['ch-01'].code).toBe('const a = 42;');
    expect(merged.bookmarks).toHaveLength(2);
    expect(merged.capstoneMilestones).toEqual({ m1: true, m2: true });
  });

  it('converts legacy jsLearningHub_v1 JSON to v2 course bucket schema', () => {
    const legacy = {
      version: 1,
      theme: 'light',
      currentDay: 4,
      completedDays: [1, 2, 4],
      quizScores: {
        1: { score: 3, total: 3, completedAt: '2025-12-01T00:00:00.000Z' },
      },
      notes: { 2: 'Check coercion rules' },
      completedExercises: ['ch-d1-1'],
      bookmarks: [{ day: 2, stepIndex: 1, label: 'Data Types' }],
      streak: { count: 5, lastStudyDate: '2025-12-02' },
    };

    const v2 = parseAndConvertBackup(legacy);
    expect(v2.version).toBe(2);
    expect(v2.activeCourseId).toBe('js-30-days');
    expect(v2.courses['js-30-days'].currentLessonId).toBe('day-04');
    expect(v2.courses['js-30-days'].completedLessons).toEqual(['day-01', 'day-02', 'day-04']);
    expect(v2.courses['js-30-days'].quizScores['day-01'].bestScore).toBe(3);
    expect(v2.courses['js-30-days'].notes['day-02'].text).toBe('Check coercion rules');
    expect(v2.stats.current_streak).toBe(5);
  });

  it('isolates guest storage key from authenticated user key', () => {
    const uid = 'user-123-abc';
    const userKey = getStorageKeyForUser(uid);
    expect(GUEST_STORAGE_KEY).toBe('devHub_guest_v2');
    expect(userKey).toBe('devHub_user_user-123-abc_v2');
    expect(getStorageKeyForUser(null)).toBe(GUEST_STORAGE_KEY);

    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify({ guestOnly: true }));
    localStorage.setItem(userKey, JSON.stringify({ cloudCache: true }));

    clearUserLocalCache(uid);
    expect(localStorage.getItem(userKey)).toBeNull();
    expect(localStorage.getItem(GUEST_STORAGE_KEY)).toContain('guestOnly');
  });
});
