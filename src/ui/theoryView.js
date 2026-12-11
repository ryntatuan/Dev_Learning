import { LESSONS } from '../config/lessons.js';

export function createTheoryView({ onTryIt, onSelectDay, onStepChanged, onGoToExercises, onModeChange, onToggleBookmark, isStepBookmarked }) {
  const stepContainerEl = document.getElementById('theory-step-container');
  const fullContainerEl = document.getElementById('theory-full-container');

  const groupBadgeEl = document.getElementById('theory-group-badge');
  const stepSelectEl = document.getElementById('theory-step-select');
  const bookmarkBtn = document.getElementById('theory-bookmark-btn');
  const progressWrapEl = document.getElementById('theory-step-progress');
  const stepBannerEl = document.getElementById('theory-step-banner');
  const stepCounterEl = document.getElementById('theory-step-counter');
  const stepTitleEl = document.getElementById('theory-step-title');
  const stepArticleEl = document.getElementById('theory-step-article');
  const stepNavEl = document.getElementById('theory-step-nav');

  const theoryArticleEl = document.getElementById('theory-article');
  const tocListEl = document.getElementById('toc-list');
  const tocPanelEl = document.getElementById('toc-panel');
  const pagerEl = document.getElementById('lesson-pager');
  const contentAreaEl = document.getElementById('content-area');

  const modeStepBtn = document.getElementById('mode-step-btn');
  const modeFullBtn = document.getElementById('mode-full-btn');

  let currentLesson = null;
  let currentProcessed = null;
  let currentState = null;
  let currentStepIdx = 0;

  modeStepBtn?.addEventListener('click', () => onModeChange?.('step'));
  modeFullBtn?.addEventListener('click', () => onModeChange?.('full'));

  stepSelectEl?.addEventListener('change', () => {
    goToStep(Number(stepSelectEl.value));
  });

  bookmarkBtn?.addEventListener('click', () => {
    if (!currentLesson || !currentProcessed) return;
    const step = currentProcessed.theorySteps?.[currentStepIdx];
    if (!step) return;
    onToggleBookmark?.({
      day: currentLesson.day,
      stepIndex: currentStepIdx,
      label: `${currentLesson.title} — ${step.title}`,
    });
    updateBookmarkButton();
  });

  function updateBookmarkButton() {
    if (!bookmarkBtn || !currentLesson) return;
    const active = isStepBookmarked?.(currentLesson.day, currentStepIdx);
    bookmarkBtn.innerHTML = `<svg class="ui-icon" viewBox="0 0 24 24"${active ? ' style="fill:currentColor"' : ''}><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg> ${active ? 'Bookmarked' : 'Bookmark'}`;
    bookmarkBtn.classList.toggle('completed', Boolean(active));
  }

  function renderLesson(lesson, processed, state, forcedStepIdx = null) {
    currentLesson = lesson;
    currentProcessed = processed;
    currentState = state;

    const steps = processed.theorySteps || [];
    const savedIdx = forcedStepIdx !== null ? forcedStepIdx : (state.stepProgress?.[String(lesson.day)] || 0);
    currentStepIdx = Math.max(0, Math.min(savedIdx, Math.max(0, steps.length - 1)));

    theoryArticleEl.innerHTML = processed.theoryHtml;
    enhanceCodeBlocks(theoryArticleEl, onTryIt);
    wireAccordions(theoryArticleEl);
    renderToc(processed.toc);
    renderPager(lesson);

    applyMode(state.viewMode || 'step');
    renderCurrentStep(true);
  }

  function applyMode(viewMode) {
    const isStep = viewMode !== 'full';
    modeStepBtn.classList.toggle('active', isStep);
    modeFullBtn.classList.toggle('active', !isStep);

    stepContainerEl.classList.toggle('hidden', !isStep);
    progressWrapEl.classList.toggle('hidden', !isStep);
    stepSelectEl.classList.toggle('hidden', !isStep);
    groupBadgeEl.classList.toggle('hidden', !isStep);

    fullContainerEl.classList.toggle('hidden', isStep);
    pagerEl.classList.toggle('hidden', isStep);
  }

  function goToStep(index) {
    if (!currentProcessed) return;
    const steps = currentProcessed.theorySteps || [];
    if (index < 0 || index >= steps.length) return;
    currentStepIdx = index;
    renderCurrentStep(true);
    contentAreaEl.scrollTop = 0;
  }

  function renderCurrentStep(notifyChange = false) {
    if (!currentProcessed || !currentLesson) return;
    const steps = currentProcessed.theorySteps || [];
    if (steps.length === 0) return;

    const step = steps[currentStepIdx];
    const visited = new Set(currentState.completedSteps?.[String(currentLesson.day)] || []);
    visited.add(currentStepIdx);

    // Header & Dropdown
    groupBadgeEl.textContent = step.group || currentLesson.title;
    stepCounterEl.textContent = `Step ${currentStepIdx + 1} / ${steps.length}`;
    stepTitleEl.textContent = step.title;
    updateBookmarkButton();

    stepSelectEl.innerHTML = '';
    steps.forEach((s, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      const mark = visited.has(i) ? '✓ ' : '';
      opt.textContent = `${mark}${i + 1}. ${s.title}`;
      if (i === currentStepIdx) opt.selected = true;
      stepSelectEl.appendChild(opt);
    });

    // Segmented progress bar
    progressWrapEl.innerHTML = '';
    steps.forEach((s, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'seg-dot';
      if (visited.has(i)) dot.classList.add('visited');
      if (i === currentStepIdx) dot.classList.add('active');
      dot.title = `Step ${i + 1}: ${s.title}`;
      dot.addEventListener('click', () => goToStep(i));
      progressWrapEl.appendChild(dot);
    });

    // Banner (only on Step 1 if present)
    if (step.bannerHtml) {
      stepBannerEl.innerHTML = step.bannerHtml;
      stepBannerEl.classList.remove('hidden');
    } else {
      stepBannerEl.innerHTML = '';
      stepBannerEl.classList.add('hidden');
    }

    // Step Content
    stepArticleEl.innerHTML = step.html || '<p>Review the instructions in the next step or switch to Exercises.</p>';
    enhanceCodeBlocks(stepArticleEl, onTryIt);
    wireAccordions(stepArticleEl);

    // Step Footer Nav
    stepNavEl.innerHTML = '';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-outline';
    prevBtn.textContent = '← Previous Step';
    prevBtn.disabled = currentStepIdx === 0;
    prevBtn.addEventListener('click', () => goToStep(currentStepIdx - 1));
    stepNavEl.appendChild(prevBtn);

    if (currentStepIdx < steps.length - 1) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn btn-primary';
      nextBtn.textContent = 'Continue →';
      nextBtn.addEventListener('click', () => goToStep(currentStepIdx + 1));
      stepNavEl.appendChild(nextBtn);
    } else {
      const finishBtn = document.createElement('button');
      finishBtn.type = 'button';
      finishBtn.className = 'btn btn-success';
      finishBtn.textContent = 'Practice Exercises →';
      finishBtn.addEventListener('click', () => onGoToExercises?.());
      stepNavEl.appendChild(finishBtn);
    }

    if (notifyChange) {
      onStepChanged?.(currentLesson, step, currentStepIdx);
    }
  }

  function getActiveStep() {
    if (!currentProcessed) return null;
    return currentProcessed.theorySteps?.[currentStepIdx] || null;
  }

  function renderError(lesson, error) {
    const html = `
      <div class="empty-state-card">
        <h3>Could not load Day ${lesson.day}: ${lesson.title}</h3>
        <p>${error.message}</p>
        <p>Make sure the local server is running from the repository root (<code>node js-learning-hub/serve.mjs</code>).</p>
      </div>
    `;
    stepArticleEl.innerHTML = html;
    theoryArticleEl.innerHTML = html;
    tocListEl.innerHTML = '';
  }

  function renderToc(toc) {
    tocListEl.innerHTML = '';
    if (!toc || toc.length === 0) {
      tocPanelEl.classList.add('hidden');
      return;
    }
    tocPanelEl.classList.remove('hidden');

    toc.forEach((item) => {
      const link = document.createElement('a');
      link.href = `#${item.id}`;
      link.className = `toc-link level-${item.level}`;
      link.textContent = item.text;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.getElementById(item.id);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      tocListEl.appendChild(link);
    });
  }

  function renderPager(lesson) {
    pagerEl.innerHTML = '';
    const prev = LESSONS.find((l) => l.day === lesson.day - 1);
    const next = LESSONS.find((l) => l.day === lesson.day + 1);

    if (prev) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pager-btn prev';
      btn.innerHTML = `<span class="pager-dir">← Previous Day</span><span class="pager-title">Day ${String(prev.day).padStart(2, '0')}: ${prev.title}</span>`;
      btn.addEventListener('click', () => onSelectDay(prev.day));
      pagerEl.appendChild(btn);
    }

    if (next) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pager-btn next';
      btn.innerHTML = `<span class="pager-dir">Next Day →</span><span class="pager-title">Day ${String(next.day).padStart(2, '0')}: ${next.title}</span>`;
      btn.addEventListener('click', () => onSelectDay(next.day));
      pagerEl.appendChild(btn);
    }
  }

  function stepRelative(delta) {
    goToStep(currentStepIdx + delta);
  }

  return { renderLesson, applyMode, getActiveStep, goToStep, stepRelative, renderError };
}

export function enhanceCodeBlocks(containerEl, onTryIt) {
  const pres = containerEl.querySelectorAll('pre');
  pres.forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block-card')) return;
    const codeEl = pre.querySelector('code');
    if (!codeEl) return;

    const rawCode = codeEl.textContent || '';
    const langMatch = (codeEl.className || '').match(/language-([\w-]+)/);
    const lang = (langMatch ? langMatch[1] : 'text').toLowerCase();

    if (window.Prism) {
      window.Prism.highlightElement(codeEl);
    }

    const card = document.createElement('div');
    card.className = 'code-block-card';

    const header = document.createElement('div');
    header.className = 'code-block-header';

    const badge = document.createElement('span');
    badge.className = 'code-lang-badge';
    badge.textContent = lang === 'js' ? 'javascript' : lang;

    const actions = document.createElement('div');
    actions.className = 'code-block-actions';

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn-copy';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawCode);
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
      } catch {
        copyBtn.textContent = 'Failed';
      }
    });
    actions.appendChild(copyBtn);

    const isRunnableJs = ['js', 'javascript'].includes(lang);
    if (isRunnableJs) {
      const tryBtn = document.createElement('button');
      tryBtn.type = 'button';
      tryBtn.className = 'btn-try-it';
      tryBtn.innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24"><polygon points="6 3 20 12 6 21 6 3"/></svg> Try it';
      tryBtn.title = 'Load and run this example in the Live Playground';
      tryBtn.addEventListener('click', () => onTryIt(rawCode));
      actions.appendChild(tryBtn);
    }

    header.appendChild(badge);
    header.appendChild(actions);

    pre.parentNode.insertBefore(card, pre);
    card.appendChild(header);
    card.appendChild(pre);
  });
}

function wireAccordions(containerEl) {
  containerEl.querySelectorAll('.substep-accordion').forEach((acc) => {
    const toggleAllBtn = acc.querySelector('.accordion-toggle-all');
    const items = Array.from(acc.querySelectorAll('details.substep-item'));
    if (!toggleAllBtn || items.length === 0) return;

    toggleAllBtn.addEventListener('click', () => {
      const allOpen = items.every((d) => d.open);
      items.forEach((d) => { d.open = !allOpen; });
      toggleAllBtn.textContent = allOpen ? 'Expand All' : 'Collapse All';
    });
  });
}
