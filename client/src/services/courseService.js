import { courseAssetUrl, registryUrl } from '../config/assetUrl.js';
import { processMarkdownLesson, processStructuredLesson } from '../engines/contentEngine.js';

let registryCache = null;
const courseCache = new Map();
const lessonViewModelCache = new Map();
const jsonAssetCache = new Map();
const textAssetCache = new Map();

export async function fetchRegistry() {
  if (registryCache) return registryCache;
  const res = await fetch(registryUrl());
  if (!res.ok) throw new Error(`Không tải được registry.json (HTTP ${res.status})`);
  const data = await res.json();
  registryCache = data.courses || [];
  return registryCache;
}

export async function fetchCourse(courseId) {
  if (courseCache.has(courseId)) return courseCache.get(courseId);
  const res = await fetch(courseAssetUrl(courseId, 'course.json'));
  if (!res.ok) throw new Error(`Không tìm thấy khóa học "${courseId}" (HTTP ${res.status})`);
  const course = await res.json();
  courseCache.set(courseId, course);
  return course;
}

export async function fetchLessonViewModel(course, lesson) {
  const cacheKey = `${course.id}:${lesson.id}`;
  if (lessonViewModelCache.has(cacheKey)) return lessonViewModelCache.get(cacheKey);

  const res = await fetch(courseAssetUrl(course.id, lesson.sourcePath));
  if (!res.ok) throw new Error(`Không tải được nội dung bài "${lesson.title}" (HTTP ${res.status})`);

  let viewModel;
  if (course.format === 'structured-json') {
    const json = await res.json();
    viewModel = processStructuredLesson(json, { course, lesson });
  } else {
    const rawMd = await res.text();
    viewModel = processMarkdownLesson(rawMd, { course, lesson });
  }

  lessonViewModelCache.set(cacheKey, viewModel);
  return viewModel;
}

async function fetchOptionalJson(courseId, relPath, fallback) {
  const key = `${courseId}:${relPath}`;
  if (jsonAssetCache.has(key)) return jsonAssetCache.get(key);
  try {
    const res = await fetch(courseAssetUrl(courseId, relPath));
    if (!res.ok) {
      jsonAssetCache.set(key, fallback);
      return fallback;
    }
    const data = await res.json();
    jsonAssetCache.set(key, data);
    return data;
  } catch {
    jsonAssetCache.set(key, fallback);
    return fallback;
  }
}

export function fetchCourseQuizzes(courseId) {
  return fetchOptionalJson(courseId, 'quizzes.json', {});
}

export function fetchCourseChallenges(courseId) {
  return fetchOptionalJson(courseId, 'challenges.json', []);
}

export function fetchCourseDomTemplates(courseId) {
  return fetchOptionalJson(courseId, 'dom-templates.json', {});
}

export function fetchCourseGlossary(courseId) {
  return fetchOptionalJson(courseId, 'glossary.json', []);
}

export async function fetchCourseDataset(courseId, relPath) {
  const key = `${courseId}:${relPath}`;
  if (textAssetCache.has(key)) return textAssetCache.get(key);
  try {
    const res = await fetch(courseAssetUrl(courseId, relPath));
    if (!res.ok) return '';
    const txt = await res.text();
    textAssetCache.set(key, txt);
    return txt;
  } catch {
    return '';
  }
}
