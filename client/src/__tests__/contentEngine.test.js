import { describe, expect, it } from 'vitest';
import { processMarkdownLesson, processStructuredLesson } from '../engines/contentEngine.js';

describe('contentEngine multi-course processing', () => {
  it('processes JS markdown conventions, image rewrite, lazy loading, and H4 accordions', () => {
    const jsCourse = {
      id: 'js-30-days',
      format: 'markdown',
      markdownConventions: {
        stripBeforeHeadingPattern: '^#\\s+(?:📔\\s*)?Day\\s+\\d+.*$',
        exerciseHeadingPattern: '^#{1,2}\\s*(?:💻\\s*)?(?:Day\\s+\\d+\\s*:\\s*)?Exercises?\\b.*$',
        stripNavPattern: '^\\[(?:<<\\s*)?Day\\s+\\d+.*?\\)$',
      },
      lessons: [{ id: 'day-05', order: 5, title: 'Arrays' }],
    };

    const rawMd = `
<div align="center">Author Badge</div>
[<< Day 4](../04_Day_Conditionals/04_day_conditionals.md)
# 📔 Day 5
## Arrays
### Methods
![Array](./../images/array_index.png)
#### push
#### pop
#### slice
## 💻 Exercise
1. Declare an empty array
`;

    const vm = processMarkdownLesson(rawMd, { course: jsCourse, lesson: jsCourse.lessons[0] });
    expect(vm.courseId).toBe('js-30-days');
    expect(vm.lessonId).toBe('day-05');
    expect(vm.theorySteps.length).toBe(1);
    expect(vm.theorySteps[0].stepId).toBe('day-05--methods');
    expect(vm.theorySteps[0].html).toContain('/courses/js-30-days/images/array_index.png');
    expect(vm.theorySteps[0].html).toContain('loading="lazy"');
    expect(vm.theorySteps[0].html).toContain('substep-accordion');
    expect(vm.exerciseTasks.length).toBe(1);
  });

  it('processes non-JS markdown without Day N headings and keeps stable stepIds', () => {
    const course = {
      id: '_smoke-test',
      format: 'markdown',
      lessons: [{ id: 'intro', order: 1, title: 'Smoke Intro' }],
    };

    const mdV1 = `# Intro\n## Concept One\nHello\n## Concept Two\nWorld`;
    const mdV2 = `# Intro\n## Concept One\nHello\n## Concept Inserted\nNew\n## Concept Two\nWorld`;

    const vm1 = processMarkdownLesson(mdV1, { course, lesson: course.lessons[0] });
    const vm2 = processMarkdownLesson(mdV2, { course, lesson: course.lessons[0] });

    const twoInV1 = vm1.theorySteps.find((s) => s.title === 'Concept Two');
    const twoInV2 = vm2.theorySteps.find((s) => s.title === 'Concept Two');
    expect(twoInV1.stepId).toBe('intro--concept-two');
    expect(twoInV2.stepId).toBe(twoInV1.stepId);
  });

  it('processes structured bilingual JSON lessons (BAPM shape)', () => {
    const bapmCourse = {
      id: 'bapm-knowledge',
      format: 'structured-json',
      lessons: [{ id: 'AG-U1-L1', order: 1, title: 'Agile Manifesto' }],
    };

    const jsonLesson = {
      lesson_id: 'AG-U1-L1',
      title: 'Agile Manifesto',
      title_vi: 'Tuyên ngôn Agile',
      mermaid_diagram: 'flowchart LR\nA --> B',
      key_takeaways: ['Individuals and interactions'],
      real_world_example: '**Context:** Loan feature',
      steps: [
        {
          step_type: 'THEORY_CARD',
          heading: 'Four Values',
          heading_vi: '4 Giá trị',
          content: 'Working software over docs.',
          content_vi: 'Phần mềm chạy tốt hơn tài liệu.',
        },
      ],
    };

    const vm = processStructuredLesson(jsonLesson, {
      course: bapmCourse,
      lesson: bapmCourse.lessons[0],
    });
    expect(vm.theorySteps.length).toBe(3);
    expect(vm.theorySteps[0].stepId).toBe('AG-U1-L1--four-values');
    expect(vm.theorySteps[0].htmlVi).toContain('Phần mềm chạy tốt');
    expect(vm.mermaidDiagram).toContain('flowchart LR');
  });
});
