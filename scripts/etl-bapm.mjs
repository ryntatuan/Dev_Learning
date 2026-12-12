import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOURCE_KB = process.env.BAPM_SOURCE_DIR || 'D:/1.Jobs/6.PersonalProject/3.BAPM_Knowledge/knowledge_base';
const TARGET_DIR = path.join(ROOT, 'client', 'public', 'courses', 'bapm-knowledge');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'step';
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function main() {
  if (!fs.existsSync(SOURCE_KB)) {
    console.error(`Source BAPM knowledge_base not found at: ${SOURCE_KB}`);
    process.exit(1);
  }

  const indexPath = path.join(SOURCE_KB, 'curriculum_index.json');
  const index = readJson(indexPath);

  const unitsDir = path.join(SOURCE_KB, 'canonical', 'units');
  const questionsDir = path.join(SOURCE_KB, 'canonical', 'questions');
  const glossaryPath = path.join(SOURCE_KB, 'canonical', 'glossary_vi.json');

  // Load all 52 canonical unit JSONs indexed by unit_id
  const unitMap = new Map();
  for (const file of fs.readdirSync(unitsDir).filter((f) => f.endsWith('.json'))) {
    const unit = readJson(path.join(unitsDir, file));
    unitMap.set(unit.unit_id, unit);
  }

  // Build ordered deduplicated unit lists per hub track
  const sharedUnitIds = [];
  const seenShared = new Set();
  const trackOrder = [
    { id: 'shared-agile-tech', title: 'Shared Core: Agile, Scrum & Technical' },
    { id: 'core-ba', title: 'Core Business Analysis (BABOK)' },
    { id: 'core-pm', title: 'Core Project Management (PMBOK)' },
    { id: 'domain-electives', title: 'Domain Electives' },
    { id: 'interview-studio', title: 'BA & PM Interview Studio' },
  ];

  const buckets = {
    'shared-agile-tech': [],
    'core-ba': [],
    'core-pm': [],
    'domain-electives': [],
    'interview-studio': [],
  };

  for (const mod of index.modules || []) {
    for (const unitId of mod.unit_ids || []) {
      const unit = unitMap.get(unitId);
      if (!unit) continue;

      if (unit.module === 'SHARED_CORE' || /^AGILE-|^TECH-/i.test(unitId)) {
        if (!seenShared.has(unitId)) {
          seenShared.add(unitId);
          sharedUnitIds.push(unitId);
          buckets['shared-agile-tech'].push(unit);
        }
        continue;
      }

      if (mod.module === 'CORE_BA') {
        buckets['core-ba'].push(unit);
      } else if (mod.module === 'CORE_PM') {
        buckets['core-pm'].push(unit);
      } else if (mod.module === 'DOMAIN_ELECTIVES') {
        buckets['domain-electives'].push(unit);
      } else if (mod.module === 'INTERVIEW_STUDIO') {
        buckets['interview-studio'].push(unit);
      }
    }
  }

  // Clean and recreate target lessons directory
  const lessonsOutDir = path.join(TARGET_DIR, 'lessons');
  fs.rmSync(lessonsOutDir, { recursive: true, force: true });
  fs.mkdirSync(lessonsOutDir, { recursive: true });

  const courseLessons = [];
  const validLessonIds = new Set();
  const firstLessonByUnit = new Map();
  const seenUnits = new Set();
  let orderCounter = 1;
  let totalSteps = 0;

  for (const track of trackOrder) {
    for (const unit of buckets[track.id]) {
      if (seenUnits.has(unit.unit_id)) continue;
      seenUnits.add(unit.unit_id);

      for (const lesson of unit.lessons || []) {
        const lid = lesson.lesson_id;
        validLessonIds.add(lid);
        if (!firstLessonByUnit.has(unit.unit_id)) {
          firstLessonByUnit.set(unit.unit_id, lid);
        }

        const steps = (lesson.steps || []).map((step, sIdx) => {
          const slug = slugify(step.heading || `step-${sIdx + 1}`);
          return {
            step_id: `${lid}--s${sIdx + 1}-${slug}`,
            step_type: step.step_type || 'concept',
            heading: step.heading || `Section ${sIdx + 1}`,
            heading_vi: step.heading_vi || step.heading || `Phần ${sIdx + 1}`,
            content: step.content || '',
            content_vi: step.content_vi || '',
          };
        });

        totalSteps += steps.length;

        const lessonPayload = {
          lesson_id: lid,
          unit_id: unit.unit_id,
          unit_title: unit.title,
          unit_title_vi: unit.title_vi || unit.title,
          title: lesson.title,
          title_vi: lesson.title_vi || lesson.title,
          mermaid_diagram: lesson.mermaid_diagram || null,
          key_takeaways: Array.isArray(lesson.key_takeaways) ? lesson.key_takeaways : [],
          real_world_example: lesson.real_world_example || '',
          steps,
        };

        fs.writeFileSync(
          path.join(lessonsOutDir, `${lid}.json`),
          JSON.stringify(lessonPayload, null, 2),
          'utf8'
        );

        courseLessons.push({
          id: lid,
          order: orderCounter++,
          trackId: track.id,
          unitId: unit.unit_id,
          title: lesson.title,
          titleVi: lesson.title_vi || lesson.title,
          sourcePath: `lessons/${lid}.json`,
          tags: [unit.unit_id, track.id, ...(unit.domain_id ? [unit.domain_id] : [])],
          stepCount: steps.length,
        });
      }
    }
  }

  // Transform all 984 canonical question JSONs into quizzes.json keyed by lessonId
  const quizzesByLesson = {};
  let totalQuestions = 0;

  for (const qFile of fs.readdirSync(questionsDir).filter((f) => f.endsWith('.json')).sort()) {
    const q = readJson(path.join(questionsDir, qFile));
    const targetLessonId = validLessonIds.has(q.lesson_id)
      ? q.lesson_id
      : firstLessonByUnit.get(q.unit_id);

    if (!targetLessonId) continue;
    if (!quizzesByLesson[targetLessonId]) {
      quizzesByLesson[targetLessonId] = [];
    }

    const options = (q.options || []).map((opt, idx) => ({
      id: String.fromCharCode(97 + idx),
      label: opt.label || String.fromCharCode(65 + idx),
      text: opt.text || '',
      text_vi: opt.text_vi || opt.text || '',
    }));

    const correctIdx = Number.isInteger(q.correct_index) ? q.correct_index : 0;
    const correctOption = options[correctIdx] || options[0];

    quizzesByLesson[targetLessonId].push({
      id: q.question_id,
      unit_id: q.unit_id,
      question: q.question || '',
      question_vi: q.question_vi || q.question || '',
      options,
      correctOptionId: correctOption ? correctOption.id : 'a',
      explanation: q.explanation || 'Review the lesson concepts to understand why this option is correct.',
      explanation_vi: q.explanation_vi || q.explanation || '',
    });

    totalQuestions++;
  }

  fs.writeFileSync(
    path.join(TARGET_DIR, 'quizzes.json'),
    JSON.stringify(quizzesByLesson, null, 2),
    'utf8'
  );

  // Copy glossary_vi.json cleanly as glossary.json
  let termCount = 0;
  if (fs.existsSync(glossaryPath)) {
    const glossary = readJson(glossaryPath);
    const termVi = glossary.term_vi || glossary;
    termCount = Object.keys(termVi).length;
    fs.writeFileSync(
      path.join(TARGET_DIR, 'glossary.json'),
      JSON.stringify({ term_vi: termVi }, null, 2),
      'utf8'
    );
  }

  // Write course.json manifest
  const courseManifest = {
    id: 'bapm-knowledge',
    title: 'BA & PM Knowledge Hub',
    subtitle: `${seenUnits.size} Units • ${courseLessons.length} Lessons • BABOK, PMBOK, Agile & Tech`,
    format: 'structured-json',
    contentLang: 'bilingual',
    runnerType: 'none',
    hasExercises: false,
    hasQuizzes: true,
    hasDomStudio: false,
    hasCapstone: false,
    hasGlossary: termCount > 0,
    attribution: {
      author: 'BAPM Knowledge Base',
      license: 'Educational Curriculum',
      sourceUrl: '',
    },
    tracks: trackOrder,
    lessons: courseLessons,
  };

  fs.writeFileSync(
    path.join(TARGET_DIR, 'course.json'),
    JSON.stringify(courseManifest, null, 2),
    'utf8'
  );

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        units: seenUnits.size,
        sharedDeduplicated: sharedUnitIds.length,
        lessons: courseLessons.length,
        steps: totalSteps,
        questions: totalQuestions,
        glossaryTerms: termCount,
      },
      null,
      2
    )
  );
}

main();
