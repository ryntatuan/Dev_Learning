import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSERTION_HELPER_SOURCE } from '../client/src/engines/testRunner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const COURSES_ROOT = path.join(ROOT, 'client', 'public', 'courses');
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

const errors = [];
const fail = (msg) => errors.push(msg);

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    fail(`Missing file: ${path.relative(ROOT, filePath)}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${path.relative(ROOT, filePath)}: ${err.message}`);
    return null;
  }
}

async function validateChallenges(courseDir, lessonIds, runnerType) {
  const chPath = path.join(courseDir, 'challenges.json');
  if (!fs.existsSync(chPath)) return { challenges: 0, tests: 0 };

  const challenges = readJson(chPath);
  if (!Array.isArray(challenges)) {
    fail(`${path.relative(ROOT, chPath)} must be an array`);
    return { challenges: 0, tests: 0 };
  }

  const seenIds = new Set();
  let testCount = 0;

  for (const ch of challenges) {
    if (!ch.id || seenIds.has(ch.id)) fail(`Duplicate/missing challenge id: ${ch.id}`);
    seenIds.add(ch.id);

    if (!lessonIds.has(ch.lessonId)) {
      fail(`Challenge ${ch.id} references unknown lessonId "${ch.lessonId}"`);
    }
    if (!ch.solution || !Array.isArray(ch.tests) || ch.tests.length === 0) {
      fail(`Challenge ${ch.id} missing solution or tests`);
      continue;
    }

    if (runnerType && runnerType !== 'js-worker') {
      testCount += ch.tests.length;
      continue;
    }

    const testCasesCode = ch.tests
      .map((t) => {
        const nameLit = JSON.stringify(t.name);
        return `try { await (async () => { ${t.check} })(); __results.push({ name: ${nameLit}, passed: true }); } catch (e) { __results.push({ name: ${nameLit}, passed: false, message: e.message }); }`;
      })
      .join('\n');

    const body = `
      ${ASSERTION_HELPER_SOURCE}
      const __logs = [];
      const console = {
        log: (...a) => __logs.push(a.join(' ')),
        warn: (...a) => __logs.push(a.join(' ')),
        error: (...a) => __logs.push(a.join(' ')),
      };
      const __getConsoleLogs = () => __logs;
      const __results = [];
      ${ch.solution}
      ;
      ${testCasesCode}
      return __results;
    `;

    try {
      const fn = new AsyncFunction(body);
      const results = await fn();
      for (const r of results) {
        testCount++;
        if (!r.passed) {
          fail(`Challenge ${ch.id} test "${r.name}" failed: ${r.message}`);
        }
      }
    } catch (err) {
      fail(`Challenge ${ch.id} execution threw: ${err.message}`);
    }
  }

  return { challenges: challenges.length, tests: testCount };
}

function validateQuizzes(courseDir, lessonIds) {
  const qPath = path.join(courseDir, 'quizzes.json');
  if (!fs.existsSync(qPath)) return 0;

  const quizzes = readJson(qPath);
  if (!quizzes || typeof quizzes !== 'object') {
    fail(`${path.relative(ROOT, qPath)} must be an object keyed by lessonId`);
    return 0;
  }

  const seenQIds = new Set();
  let totalQuestions = 0;

  for (const [lid, list] of Object.entries(quizzes)) {
    if (!lessonIds.has(lid)) {
      fail(`Quiz key "${lid}" in ${path.relative(ROOT, qPath)} not found in course lessons`);
    }
    if (!Array.isArray(list)) {
      fail(`Quiz entry for "${lid}" must be an array`);
      continue;
    }
    for (const q of list) {
      totalQuestions++;
      if (!q.id || seenQIds.has(q.id)) fail(`Duplicate/missing quiz id: ${q.id}`);
      seenQIds.add(q.id);

      if (!q.question || !q.explanation) {
        fail(`Quiz ${q.id} missing question or explanation`);
      }
      if (!Array.isArray(q.options) || q.options.length < 2) {
        fail(`Quiz ${q.id} must have >= 2 options`);
        continue;
      }
      const optIds = new Set();
      for (const opt of q.options) {
        if (!opt.id || !opt.text) fail(`Quiz ${q.id} has option missing id or text`);
        if (optIds.has(opt.id)) fail(`Quiz ${q.id} has duplicate option id "${opt.id}"`);
        optIds.add(opt.id);
      }
      if (!optIds.has(q.correctOptionId)) {
        fail(`Quiz ${q.id} correctOptionId "${q.correctOptionId}" not found in options`);
      }
    }
  }

  return totalQuestions;
}

async function main() {
  const registryPath = path.join(COURSES_ROOT, 'registry.json');
  const registry = readJson(registryPath);
  if (!registry || !Array.isArray(registry.courses)) {
    fail('registry.json must contain a "courses" array');
  }

  const summary = [];
  const seenCourseIds = new Set();

  for (const entry of registry?.courses || []) {
    if (!entry.id || seenCourseIds.has(entry.id)) {
      fail(`Duplicate or missing course id in registry.json: ${entry.id}`);
      continue;
    }
    seenCourseIds.add(entry.id);

    if (entry.status !== 'published') {
      continue;
    }

    const courseDir = path.join(COURSES_ROOT, entry.id);
    const course = readJson(path.join(courseDir, 'course.json'));
    if (!course) continue;

    if (course.id !== entry.id) {
      fail(`course.json id "${course.id}" mismatches registry id "${entry.id}"`);
    }

    const trackIds = new Set((course.tracks || []).map((t) => t.id));
    const lessonIds = new Set();
    let imgChecked = 0;

    for (const lesson of course.lessons || []) {
      if (!lesson.id || lessonIds.has(lesson.id)) {
        fail(`Course ${entry.id} duplicate/missing lesson id: ${lesson.id}`);
        continue;
      }
      lessonIds.add(lesson.id);

      if (!trackIds.has(lesson.trackId)) {
        fail(`Lesson ${entry.id}/${lesson.id} references unknown trackId "${lesson.trackId}"`);
      }

      const lessonFile = path.join(courseDir, lesson.sourcePath || '');
      if (!lesson.sourcePath || !fs.existsSync(lessonFile)) {
        fail(`Missing lesson file: ${path.relative(ROOT, lessonFile)}`);
        continue;
      }

      if (course.format === 'markdown') {
        const md = fs.readFileSync(lessonFile, 'utf8');
        const norm = md.replace(/(!\[[^\]]*\]\()(?:\.?\.?\/)*images\//g, '$1images/');
        for (const m of norm.matchAll(/!\[[^\]]*\]\((images\/[^)]+)\)/g)) {
          imgChecked++;
          const imgPath = path.join(courseDir, m[1]);
          if (!fs.existsSync(imgPath)) {
            fail(`Missing image referenced in ${entry.id}/${lesson.id}: ${m[1]}`);
          }
        }
      } else if (course.format === 'structured-json') {
        const structured = readJson(lessonFile);
        if (structured && (!Array.isArray(structured.steps) || structured.steps.length === 0)) {
          fail(`Structured lesson ${entry.id}/${lesson.id} must have a non-empty steps array`);
        }
      }
    }

    const qCount = validateQuizzes(courseDir, lessonIds);
    const chStats = await validateChallenges(courseDir, lessonIds, course.runnerType);

    summary.push({
      course: entry.id,
      lessons: lessonIds.size,
      imagesChecked: imgChecked,
      quizzes: qCount,
      challenges: chStats.challenges,
      challengeTests: chStats.tests,
    });
  }

  if (errors.length > 0) {
    console.error('Content validation failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
    process.exit(1);
  }

  console.log('Content validation passed:', JSON.stringify(summary));
}

main();
