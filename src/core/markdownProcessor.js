import { LESSONS } from '../config/lessons.js';

const lessonCache = new Map();

/**
 * Fetches and transforms a raw 30-Days-Of-JavaScript markdown file into:
 * - full theory HTML + TOC (for Full Page reference mode)
 * - theorySteps[] (micro-chunks for Step-by-Step focus mode)
 * - full exercises HTML + exerciseTasks[] (1 task per step for focused practice)
 */
export async function loadProcessedLesson(lesson) {
  if (lessonCache.has(lesson.day)) {
    return lessonCache.get(lesson.day);
  }

  const response = await fetch(lesson.mdPath);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${lesson.mdPath} (HTTP ${response.status})`);
  }

  const rawMd = await response.text();
  const processed = processMarkdown(rawMd, lesson);
  lessonCache.set(lesson.day, processed);
  return processed;
}

export function processMarkdown(rawMd, lesson) {
  let md = rawMd.replace(/\r\n/g, '\n');

  const bannerMatch = md.match(/^!\[.*?\]\(([^)]*images\/banners\/[^)]+|[^)]*day_1_1\.png)\)/m);
  const bannerLine = bannerMatch ? normalizeImagePaths(bannerMatch[0]) : '';

  const mainHeadingMatch = md.match(/^#\s+(?:📔\s*)?Day\s+\d+.*$/m);
  if (mainHeadingMatch) {
    md = md.slice(mainHeadingMatch.index);
  }

  md = md.replace(/^\[(?:<<\s*)?Day\s+\d+.*?\)\s*(?:\|\s*\[Day\s+\d+.*?\))?$/gm, '');
  md = md.replace(/\n*🎉\s*CONGRATULATIONS\s*!\s*🎉\s*$/i, '');
  md = md.replace(/^\s*<\/div>\s*$/gm, '');
  md = normalizeImagePaths(md);

  const exerciseHeadingRegex = /^#{1,2}\s*(?:💻\s*)?(?:Day\s+\d+\s*:\s*)?Exercises?\b.*$/im;
  const exMatch = md.match(exerciseHeadingRegex);

  let theoryMd = '';
  let exercisesMd = '';

  if (exMatch) {
    theoryMd = md.slice(0, exMatch.index).trim();
    exercisesMd = md.slice(exMatch.index).trim();
  } else {
    theoryMd = md.trim();
    exercisesMd = '';
  }

  if (bannerLine && theoryMd) {
    const firstNewline = theoryMd.indexOf('\n');
    if (firstNewline !== -1) {
      theoryMd = `${theoryMd.slice(0, firstNewline)}\n\n${bannerLine}\n\n${theoryMd.slice(firstNewline + 1)}`;
    } else {
      theoryMd = `${theoryMd}\n\n${bannerLine}`;
    }
  }

  const theoryStrippedOfTitle = theoryMd
    .replace(/^#\s+.*$/m, '')
    .replace(/^!\[.*?\]\(.*?\)$/m, '')
    .trim();

  if (!theoryStrippedOfTitle && exercisesMd) {
    theoryMd = `${theoryMd}\n\n> **Mini-Project Day:** This day focuses on building a hands-on project. Switch to the **💻 Exercises** tab above to read the project specification, preview screenshots, and experiment in the Sandbox.`;
  }

  if (!exercisesMd) {
    exercisesMd = `## No Separate Exercises for Day ${lesson.day}\n\nThis lesson focuses on coding style and best practices. Review the principles in the **📖 Theory** tab and apply them in the **▶ Playground**.`;
  }

  const theoryRendered = renderMarkdownToHtml(theoryMd);
  const toc = extractTocFromHtml(theoryRendered);
  const theoryHtml = rewriteInternalMdLinks(theoryRendered.html);

  const exercisesRendered = renderMarkdownToHtml(exercisesMd);
  const exercisesHtml = rewriteInternalMdLinks(exercisesRendered.html);

  const theorySteps = buildTheorySteps(theoryHtml, lesson);
  const exerciseTasks = buildExerciseTasks(exercisesHtml, lesson);

  return {
    theoryHtml,
    exercisesHtml,
    toc,
    theorySteps,
    exerciseTasks,
  };
}

/**
 * Splits a full rendered Theory HTML document into digestible micro-steps (by H2 / H3),
 * folds 3+ H4 subsections into interactive accordions, and extracts each step's first JS snippet.
 */
function buildTheorySteps(theoryHtml, lesson) {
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

    // Skip top H1 (already shown in Topbar)
    if (tag === 'H1') {
      continue;
    }

    // Capture banner image if it appears right at the start before any section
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
      currentStep = {
        group: currentGroup,
        title,
        nodes: [],
      };
      // Attach any unattached intro nodes to the first H2
      if (pendingIntroNodes.length > 0) {
        currentStep.nodes.push(...pendingIntroNodes);
        pendingIntroNodes = [];
      }
      continue;
    }

    if (tag === 'H3') {
      const h3Title = node.textContent.trim();
      // If current H2 only has 0-1 brief intro paragraphs and no code/list/table, merge it into this first H3 step
      if (currentStep && currentStep.nodes.length > 0) {
        const hasSubstantialBody = currentStep.nodes.some((n) =>
          ['PRE', 'TABLE', 'UL', 'OL', 'BLOCKQUOTE'].includes(n.tagName) ||
          n.querySelector?.('img') ||
          n.textContent.trim().length > 260
        );
        if (!hasSubstantialBody && currentStep.title === currentGroup) {
          const carried = currentStep.nodes;
          currentStep = {
            group: currentGroup,
            title: h3Title,
            nodes: [...carried],
          };
          continue;
        }
      }

      if (currentStep && currentStep.nodes.length === 0) {
        currentStep = {
          group: currentGroup,
          title: h3Title,
          nodes: [],
        };
        continue;
      }

      flushStep();
      currentStep = {
        group: currentGroup,
        title: h3Title,
        nodes: [...pendingIntroNodes],
      };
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

  // Fallback if a lesson had no H2/H3 at all
  if (rawSteps.length === 0) {
    rawSteps.push({
      group: lesson.title,
      title: `Day ${String(lesson.day).padStart(2, '0')}: ${lesson.title}`,
      nodes: pendingIntroNodes,
    });
  }

  return rawSteps.map((step, index) => {
    const container = document.createElement('div');
    step.nodes.forEach((n) => container.appendChild(n.cloneNode(true)));

    // Convert dense H4 sub-sections (3+ H4s, e.g. 16 Array methods) into collapsible accordions
    accordionizeH4Sections(container);

    const defaultCode = extractFirstJsSnippet(container);
    const bodyHtml = container.innerHTML;

    return {
      index,
      group: step.group,
      title: step.title,
      bannerHtml: index === 0 ? bannerHtml : '',
      html: bodyHtml,
      defaultCode,
    };
  });
}

function accordionizeH4Sections(container) {
  const h4s = container.querySelectorAll(':scope > h4');
  if (h4s.length < 3) return;

  const children = Array.from(container.children);
  const resultNodes = [];
  let i = 0;

  // Keep any intro content before the first H4
  while (i < children.length && children[i].tagName !== 'H4') {
    resultNodes.push(children[i]);
    i++;
  }

  const accordionWrap = document.createElement('div');
  accordionWrap.className = 'substep-accordion';

  const toolbar = document.createElement('div');
  toolbar.className = 'accordion-toolbar';
  toolbar.innerHTML = `<span class="accordion-count">${h4s.length} topics in this step — click to expand</span><button type="button" class="btn btn-ghost btn-sm accordion-toggle-all">Expand All</button>`;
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

/**
 * Splits the Exercises section into individual bite-sized task cards,
 * preserving each Level's shared starter code (e.g. countries, webTechs, users).
 */
function buildExerciseTasks(exercisesHtml, lesson) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(exercisesHtml, 'text/html');
  const children = Array.from(doc.body.children);

  const tasks = [];
  let currentLevel = `Day ${String(lesson.day).padStart(2, '0')}`;
  let sharedPreambleNodes = [];
  let sharedContextCode = '';

  for (const node of children) {
    const tag = node.tagName;

    if (tag === 'H1' || tag === 'H2') {
      continue;
    }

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
          id: `day${lesson.day}-task${taskNum}`,
          index: tasks.length,
          level: currentLevel,
          title: `Exercise ${taskNum}`,
          promptHtml: li.innerHTML,
          contextHtml,
          starterCode: snippetInLi || sharedContextCode || `// Day ${lesson.day} - ${currentLevel} - Exercise ${taskNum}\n`,
        });
      });
      continue;
    }

    // Any code block or note between Level heading and <ol> becomes shared context for that Level
    sharedPreambleNodes.push(node);
    const code = extractFirstJsSnippet(node);
    if (code) {
      sharedContextCode = sharedContextCode ? `${sharedContextCode}\n\n${code}` : code;
    }
  }

  return tasks;
}

function extractFirstJsSnippet(rootEl) {
  if (!rootEl) return '';
  const codeEls = rootEl.querySelectorAll
    ? rootEl.querySelectorAll('pre > code')
    : [];
  for (const codeEl of codeEls) {
    const cls = (codeEl.className || '').toLowerCase();
    if (cls.includes('language-js') || cls.includes('language-javascript') || cls === '') {
      return codeEl.textContent.trim();
    }
  }
  return '';
}

function normalizeImagePaths(text) {
  let out = text.replace(
    /(!\[[^\]]*\]\()(?:\.?\.?\/)*images\//g,
    '$1./content/images/'
  );
  out = out.replace(
    /(<img[^>]+src=["'])(?:\.?\.?\/)*images\//gi,
    '$1./content/images/'
  );
  return out;
}

function renderMarkdownToHtml(markdownText) {
  if (!window.marked) {
    return { html: `<pre>${escapeHtml(markdownText)}</pre>` };
  }
  const html = window.marked.parse(markdownText, {
    gfm: true,
    breaks: false,
  });
  return { html };
}

function extractTocFromHtml(rendered) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rendered.html, 'text/html');
  const usedIds = new Set();
  const toc = [];

  const headings = doc.querySelectorAll('h1, h2, h3, h4');
  headings.forEach((h) => {
    const text = h.textContent.trim();
    if (!text) return;

    let slug = slugify(text);
    if (!slug) slug = 'section';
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

function rewriteInternalMdLinks(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') || '';
    if (href.startsWith('#')) return;

    if (/\.md(#.*)?$/i.test(href)) {
      if (/readme\.md/i.test(href)) {
        a.setAttribute('href', '#day-1');
        a.removeAttribute('target');
        return;
      }
      const dayMatch = href.match(/(\d{2})_(?:day|booleans)/i);
      const matchedDay = dayMatch ? Number(dayMatch[1]) : null;
      const matchedLesson = matchedDay
        ? LESSONS.find((l) => l.day === matchedDay)
        : LESSONS.find((l) => href.toLowerCase().includes(l.mdPath.split('/').pop().toLowerCase()));
      if (matchedLesson) {
        a.setAttribute('href', `#day-${matchedLesson.day}`);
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

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
