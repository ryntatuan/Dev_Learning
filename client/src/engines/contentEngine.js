import { marked } from 'marked';
import DOMPurify from 'dompurify';
import Prism from 'prismjs';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-go';
import { courseAssetUrl } from '../config/assetUrl.js';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-') || 'section';
}

export function buildStableStepId(lessonId, headingTitle, usedStepIds) {
  const base = `${lessonId}--${slugify(headingTitle)}`;
  if (!usedStepIds) return base;
  let candidate = base;
  let n = 2;
  while (usedStepIds.has(candidate)) {
    candidate = `${base}-${n++}`;
  }
  usedStepIds.add(candidate);
  return candidate;
}

export function highlightCodeHtml(code, lang = 'javascript') {
  const normalized =
    lang === 'js'
      ? 'javascript'
      : lang === 'py'
        ? 'python'
        : lang === 'ts'
          ? 'typescript'
          : lang;
  const grammar = Prism.languages[normalized];
  if (grammar) {
    return Prism.highlight(code, grammar, normalized);
  }
  return escapeHtml(code);
}

/**
 * Processes a Markdown lesson using course-level conventions (zero JS-only hardcoding).
 */
export function processMarkdownLesson(rawMd, { course, lesson }) {
  let md = String(rawMd || '').replace(/\r\n/g, '\n');
  const conv = course?.markdownConventions || {};

  // Capture optional banner image before optional top-stripping
  const bannerMatch = md.match(/^!\[.*?\]\(([^)]*images\/banners\/[^)]+|[^)]*day_1_1\.png)\)/m);
  const bannerLine = bannerMatch ? normalizeImagePaths(bannerMatch[0], course.id) : '';

  if (conv.stripBeforeHeadingPattern) {
    const stripRegex = new RegExp(conv.stripBeforeHeadingPattern, 'm');
    const headingMatch = md.match(stripRegex);
    if (headingMatch) {
      md = md.slice(headingMatch.index);
    }
  }

  if (conv.stripNavPattern) {
    const navRegex = new RegExp(conv.stripNavPattern, 'gm');
    md = md.replace(navRegex, '');
  }

  md = md.replace(/\n*🎉\s*CONGRATULATIONS\s*!\s*🎉\s*$/i, '');
  md = md.replace(/^\s*<\/div>\s*$/gm, '');
  md = normalizeImagePaths(md, course.id);

  let theoryMd = md.trim();
  let exercisesMd = '';

  if (conv.exerciseHeadingPattern) {
    const exRegex = new RegExp(conv.exerciseHeadingPattern, 'im');
    const exMatch = md.match(exRegex);
    if (exMatch) {
      theoryMd = md.slice(0, exMatch.index).trim();
      exercisesMd = md.slice(exMatch.index).trim();
    }
  }

  if (bannerLine && theoryMd) {
    const firstNewline = theoryMd.indexOf('\n');
    if (firstNewline !== -1) {
      theoryMd = `${theoryMd.slice(0, firstNewline)}\n\n${bannerLine}\n\n${theoryMd.slice(firstNewline + 1)}`;
    } else {
      theoryMd = `${theoryMd}\n\n${bannerLine}`;
    }
  }

  const strippedBody = theoryMd
    .replace(/^#\s+.*$/m, '')
    .replace(/^!\[.*?\]\(.*?\)$/m, '')
    .trim();

  if (!strippedBody && exercisesMd) {
    theoryMd = `${theoryMd}\n\n> **Mini-Project:** This lesson focuses on hands-on project practice. Switch to the **Exercises** tab to view prompts, previews, and code live.`;
  }

  const theoryRendered = renderMarkdownSanitized(theoryMd);
  const toc = assignHeadingIdsAndExtractToc(theoryRendered);
  const theoryHtml = postProcessHtml(theoryRendered.html, course);

  const exercisesHtml = exercisesMd
    ? postProcessHtml(renderMarkdownSanitized(exercisesMd).html, course)
    : '';

  const theorySteps = buildTheorySteps(theoryHtml, course, lesson);
  const exerciseTasks = exercisesHtml ? buildExerciseTasks(exercisesHtml, lesson, course) : [];

  return {
    courseId: course.id,
    lessonId: lesson.id,
    title: lesson.title,
    toc,
    theoryHtml,
    exercisesHtml,
    theorySteps,
    exerciseTasks,
  };
}

/**
 * Processes a structured JSON lesson (used by BAPM Knowledge & bilingual courses).
 */
export function processStructuredLesson(rawJson, { course, lesson }) {
  const data = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  const usedStepIds = new Set();
  const stepsInput = Array.isArray(data.steps) ? data.steps : [];

  const theorySteps = stepsInput.map((s, index) => {
    const title = s.heading || s.title || `Step ${index + 1}`;
    const titleVi = s.heading_vi || s.title_vi || title;
    const stepId = s.step_id || buildStableStepId(lesson.id, title, usedStepIds);

    const htmlEn = postProcessHtml(renderMarkdownSanitized(s.content || '').html, course);
    const htmlVi = s.content_vi
      ? postProcessHtml(renderMarkdownSanitized(s.content_vi).html, course)
      : '';

    return {
      stepId,
      index,
      group: data.unit_title || lesson.title,
      title,
      titleVi,
      bannerHtml: '',
      html: htmlEn,
      htmlVi,
      defaultCode: '',
    };
  });

  const extraSections = [];
  if (Array.isArray(data.key_takeaways) && data.key_takeaways.length > 0) {
    const mdList = `### Key Takeaways\n\n${data.key_takeaways.map((k) => `- ${k}`).join('\n')}`;
    const stepId = buildStableStepId(lesson.id, 'key-takeaways', usedStepIds);
    extraSections.push({
      stepId,
      index: theorySteps.length,
      group: lesson.title,
      title: 'Key Takeaways',
      titleVi: 'Điểm Cốt Lõi Cần Nhớ',
      bannerHtml: '',
      html: postProcessHtml(renderMarkdownSanitized(mdList).html, course),
      htmlVi: '',
      defaultCode: '',
    });
  }

  if (data.real_world_example) {
    const stepId = buildStableStepId(lesson.id, 'real-world-example', usedStepIds);
    extraSections.push({
      stepId,
      index: theorySteps.length + extraSections.length,
      group: lesson.title,
      title: 'Real-World Case Study',
      titleVi: 'Tình Huống Thực Tế',
      bannerHtml: '',
      html: postProcessHtml(renderMarkdownSanitized(data.real_world_example).html, course),
      htmlVi: '',
      defaultCode: '',
    });
  }

  const allSteps = [...theorySteps, ...extraSections];
  const fullHtml = allSteps
    .map((s) => `<h2 id="${slugify(s.title)}">${escapeHtml(s.title)}</h2>${s.html}`)
    .join('\n');

  const toc = allSteps.map((s) => ({
    id: slugify(s.title),
    text: s.title,
    level: 2,
  }));

  return {
    courseId: course.id,
    lessonId: lesson.id,
    title: data.title || lesson.title,
    titleVi: data.title_vi || lesson.title,
    mermaidDiagram: data.mermaid_diagram || null,
    toc,
    theoryHtml: fullHtml,
    exercisesHtml: '',
    theorySteps: allSteps,
    exerciseTasks: [],
  };
}

function buildTheorySteps(theoryHtml, course, lesson) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(theoryHtml, 'text/html');
  const nodes = Array.from(doc.body.children);

  const rawSteps = [];
  let currentGroup = lesson.title;
  let bannerHtml = '';
  let pendingIntroNodes = [];
  let currentStep = null;

  const flushStep = () => {
    if (!currentStep) return;
    if (currentStep.nodes.length > 0) {
      rawSteps.push(currentStep);
    }
    currentStep = null;
  };

  for (const node of nodes) {
    const tag = node.tagName;
    if (tag === 'H1') continue;

    if (!currentStep && pendingIntroNodes.length === 0 && tag === 'P') {
      const img = node.querySelector('img');
      if (img && node.textContent.trim() === '' && /images\/banners\/|day_1_1\.png/i.test(img.getAttribute('src') || '')) {
        bannerHtml = node.outerHTML;
        continue;
      }
    }

    if (tag === 'H2') {
      flushStep();
      const title = node.textContent.trim();
      currentGroup = title;
      currentStep = { group: currentGroup, title, nodes: [] };
      if (pendingIntroNodes.length > 0) {
        currentStep.nodes.push(...pendingIntroNodes);
        pendingIntroNodes = [];
      }
      continue;
    }

    if (tag === 'H3') {
      const h3Title = node.textContent.trim();
      if (currentStep && currentStep.nodes.length > 0) {
        const hasSubstantialBody = currentStep.nodes.some(
          (n) =>
            ['PRE', 'TABLE', 'UL', 'OL', 'BLOCKQUOTE'].includes(n.tagName) ||
            n.querySelector?.('img') ||
            n.textContent.trim().length > 260
        );
        if (!hasSubstantialBody && currentStep.title === currentGroup) {
          const carried = currentStep.nodes;
          currentStep = { group: currentGroup, title: h3Title, nodes: [...carried] };
          continue;
        }
      }

      if (currentStep && currentStep.nodes.length === 0) {
        currentStep = { group: currentGroup, title: h3Title, nodes: [] };
        continue;
      }

      flushStep();
      currentStep = { group: currentGroup, title: h3Title, nodes: [...pendingIntroNodes] };
      pendingIntroNodes = [];
      continue;
    }

    if (currentStep) {
      currentStep.nodes.push(node);
    } else {
      pendingIntroNodes.push(node);
    }
  }

  flushStep();

  if (rawSteps.length === 0) {
    rawSteps.push({
      group: lesson.title,
      title: lesson.title,
      nodes: pendingIntroNodes,
    });
  }

  const usedStepIds = new Set();

  return rawSteps.map((step, index) => {
    const container = document.createElement('div');
    step.nodes.forEach((n) => container.appendChild(n.cloneNode(true)));
    accordionizeH4Sections(container);

    const stepId = buildStableStepId(lesson.id, step.title, usedStepIds);
    const defaultCode = extractFirstJsSnippet(container);

    return {
      stepId,
      index,
      group: step.group,
      title: step.title,
      bannerHtml: index === 0 ? bannerHtml : '',
      html: container.innerHTML,
      htmlVi: '',
      defaultCode,
    };
  });
}

function accordionizeH4Sections(container) {
  const h4s = Array.from(container.children).filter((el) => el.tagName === 'H4');
  if (h4s.length < 3) return;

  const children = Array.from(container.children);
  const resultNodes = [];
  let i = 0;

  while (i < children.length && children[i].tagName !== 'H4') {
    resultNodes.push(children[i]);
    i++;
  }

  const accordionWrap = document.createElement('div');
  accordionWrap.className = 'substep-accordion';

  const toolbar = document.createElement('div');
  toolbar.className = 'accordion-toolbar';
  toolbar.innerHTML = `<span class="accordion-count">${h4s.length} subsections — click to expand</span><button type="button" class="btn btn-ghost btn-sm accordion-toggle-all">Expand all</button>`;
  accordionWrap.appendChild(toolbar);

  let itemIdx = 0;
  while (i < children.length) {
    if (children[i].tagName === 'H4') {
      const details = document.createElement('details');
      details.className = 'substep-item';
      if (itemIdx === 0) details.open = true;

      const summary = document.createElement('summary');
      summary.className = 'substep-summary';
      summary.textContent = children[i].textContent.trim();
      details.appendChild(summary);

      const body = document.createElement('div');
      body.className = 'substep-body';
      i++;
      while (i < children.length && children[i].tagName !== 'H4') {
        body.appendChild(children[i]);
        i++;
      }
      details.appendChild(body);
      accordionWrap.appendChild(details);
      itemIdx++;
    } else {
      i++;
    }
  }

  container.innerHTML = '';
  resultNodes.forEach((n) => container.appendChild(n));
  container.appendChild(accordionWrap);
}

function buildExerciseTasks(exercisesHtml, lesson, course) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(exercisesHtml, 'text/html');
  const children = Array.from(doc.body.children);

  const tasks = [];
  let currentLevel = lesson.title;
  let sharedPreambleNodes = [];
  let sharedContextCode = '';

  for (const node of children) {
    const tag = node.tagName;
    if (tag === 'H1' || tag === 'H2') continue;

    if (tag === 'H3') {
      currentLevel = node.textContent.trim();
      sharedPreambleNodes = [];
      sharedContextCode = '';
      continue;
    }

    if (tag === 'OL') {
      const items = Array.from(node.children).filter((el) => el.tagName === 'LI');
      items.forEach((li) => {
        const taskNum = tasks.length + 1;
        const snippetInLi = extractFirstJsSnippet(li);
        const contextHtml = sharedPreambleNodes.map((n) => n.outerHTML).join('');
        tasks.push({
          id: `${lesson.id}--task-${taskNum}`,
          index: tasks.length,
          level: currentLevel,
          title: `Exercise ${taskNum}`,
          promptHtml: li.innerHTML,
          contextHtml,
          starterCode:
            snippetInLi ||
            sharedContextCode ||
            `${course?.runnerType === 'pyodide' ? '#' : '//'} ${lesson.title} - ${currentLevel} - Exercise ${taskNum}\n`,
        });
      });
      continue;
    }

    sharedPreambleNodes.push(node);
    const code = extractFirstJsSnippet(node);
    if (code) {
      sharedContextCode = sharedContextCode ? `${sharedContextCode}\n\n${code}` : code;
    }
  }

  return tasks;
}

function extractFirstJsSnippet(rootEl) {
  if (!rootEl?.querySelectorAll) return '';
  for (const codeEl of rootEl.querySelectorAll('pre > code')) {
    const cls = (codeEl.className || '').toLowerCase();
    if (
      cls.includes('language-js') ||
      cls.includes('language-javascript') ||
      cls.includes('language-python') ||
      cls.includes('language-py') ||
      cls === ''
    ) {
      return codeEl.textContent.trim();
    }
  }
  return '';
}

function normalizeImagePaths(text, courseId) {
  const targetPrefix = courseAssetUrl(courseId, 'images/');
  let out = text.replace(/(!\[[^\]]*\]\()(?:\.?\.?\/)*images\//g, `$1${targetPrefix}`);
  out = out.replace(/(<img[^>]+src=["'])(?:\.?\.?\/)*images\//gi, `$1${targetPrefix}`);
  return out;
}

function renderMarkdownSanitized(markdownText) {
  const rawHtml = marked.parse(markdownText || '', { gfm: true, breaks: false });
  const cleanHtml = DOMPurify.sanitize(rawHtml, {
    ADD_ATTR: ['target', 'rel', 'loading', 'decoding'],
  });
  return { html: cleanHtml };
}

function assignHeadingIdsAndExtractToc(rendered) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rendered.html, 'text/html');
  const usedIds = new Set();
  const toc = [];

  doc.querySelectorAll('h1, h2, h3, h4').forEach((h) => {
    const text = h.textContent.trim();
    if (!text) return;
    let slug = slugify(text);
    let unique = slug;
    let counter = 2;
    while (usedIds.has(unique)) {
      unique = `${slug}-${counter++}`;
    }
    usedIds.add(unique);
    h.id = unique;

    const level = Number(h.tagName.slice(1));
    if (level === 2 || level === 3) {
      toc.push({ id: unique, text, level });
    }
  });

  rendered.html = doc.body.innerHTML;
  return toc;
}

function postProcessHtml(html, course) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Add lazy loading to all images
  doc.querySelectorAll('img').forEach((img) => {
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
  });

  // Resolve internal .md links to SPA routes
  const lessons = course?.lessons || [];
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#')) return;

    if (/\.md(#.*)?$/i.test(href)) {
      if (/readme\.md/i.test(href) && lessons[0]) {
        a.setAttribute('href', `/courses/${course.id}/lessons/${lessons[0].id}`);
        a.setAttribute('data-spa-link', 'true');
        a.removeAttribute('target');
        return;
      }

      const dayMatch = href.match(/(\d{2})_(?:day|booleans)/i);
      const matchedByOrder = dayMatch ? lessons.find((l) => l.order === Number(dayMatch[1])) : null;
      const matchedByFile = matchedByOrder
        || lessons.find((l) => href.toLowerCase().includes((l.sourcePath || '').split('/').pop().toLowerCase()));

      if (matchedByFile) {
        a.setAttribute('href', `/courses/${course.id}/lessons/${matchedByFile.id}`);
        a.setAttribute('data-spa-link', 'true');
        a.removeAttribute('target');
        return;
      }
    }

    if (/^https?:\/\//i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return doc.body.innerHTML;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
