import { getChallengesByDay } from '../data/exercises/index.js';
import { DOM_TEMPLATES } from '../data/exercises/day21_30.js';
import { enhanceCodeBlocks } from './theoryView.js';

export function createExerciseView({
  onTryIt,
  onTaskChanged,
  onChallengeChanged,
  onRunChallengeTests,
  onLoadSolution,
  onToggleSolved,
  onModeChange,
}) {
  const levelBadgeEl = document.getElementById('exercise-level-badge');
  const taskSelectEl = document.getElementById('exercise-task-select');
  const solvedSummaryEl = document.getElementById('exercise-solved-summary');
  const progressWrapEl = document.getElementById('exercise-step-progress');

  // Auto-graded Challenge elements
  const autoContainerEl = document.getElementById('exercise-auto-container');
  const autoCounterPillEl = document.getElementById('auto-counter-pill');
  const autoTitleEl = document.getElementById('auto-task-title');
  const autoStatusBadgeEl = document.getElementById('auto-status-badge');
  const autoPromptEl = document.getElementById('auto-task-prompt');
  const autoHintBtn = document.getElementById('auto-hint-btn');
  const autoSolutionBtn = document.getElementById('auto-solution-btn');
  const autoRunTestsBtn = document.getElementById('auto-run-tests-btn');
  const autoHintsBox = document.getElementById('auto-hints-box');
  const autoTestResultsEl = document.getElementById('auto-test-results');
  const autoNavEl = document.getElementById('auto-task-nav');

  // Book single task elements
  const taskContainerEl = document.getElementById('exercise-task-container');
  const fullContainerEl = document.getElementById('exercise-full-container');
  const domStudioContainerEl = document.getElementById('dom-studio-container');

  const counterPillEl = document.getElementById('exercise-counter-pill');
  const taskTitleEl = document.getElementById('exercise-task-title');
  const solveBtnEl = document.getElementById('exercise-solve-btn');
  const promptEl = document.getElementById('exercise-task-prompt');
  const contextDetailsEl = document.getElementById('exercise-context-details');
  const contextBodyEl = document.getElementById('exercise-context-body');
  const taskNavEl = document.getElementById('exercise-task-nav');
  const exercisesArticleEl = document.getElementById('exercises-article');

  const modeAutoBtn = document.getElementById('ex-mode-auto-btn');
  const modeDomBtn = document.getElementById('ex-mode-dom-btn');
  const modeStepBtn = document.getElementById('ex-mode-step-btn');
  const modeFullBtn = document.getElementById('ex-mode-full-btn');

  let currentLesson = null;
  let currentChallenges = [];
  let currentTasks = [];
  let currentState = null;
  let currentChallengeIdx = 0;
  let currentTaskIdx = 0;
  let activeSubMode = 'auto';
  let revealedHintsCount = 0;

  modeAutoBtn?.addEventListener('click', () => switchSubMode('auto'));
  modeDomBtn?.addEventListener('click', () => switchSubMode('dom'));
  modeStepBtn?.addEventListener('click', () => switchSubMode('step'));
  modeFullBtn?.addEventListener('click', () => switchSubMode('full'));

  taskSelectEl?.addEventListener('change', () => {
    const idx = Number(taskSelectEl.value);
    if (activeSubMode === 'auto') goToChallenge(idx);
    else if (activeSubMode === 'step') goToTask(idx);
  });

  solveBtnEl?.addEventListener('click', () => {
    const task = currentTasks[currentTaskIdx];
    if (!task) return;
    onToggleSolved?.(task.id);
    renderCurrentTask(false);
  });

  autoHintBtn?.addEventListener('click', () => {
    const ch = currentChallenges[currentChallengeIdx];
    if (!ch || !ch.hints?.length) return;
    revealedHintsCount = Math.min(ch.hints.length, revealedHintsCount + 1);
    renderHints(ch);
  });

  autoSolutionBtn?.addEventListener('click', () => {
    const ch = currentChallenges[currentChallengeIdx];
    if (!ch) return;
    if (!window.confirm('Load the reference solution into the Playground editor?')) return;
    onLoadSolution?.(ch.solution);
  });

  autoRunTestsBtn?.addEventListener('click', () => {
    const ch = currentChallenges[currentChallengeIdx];
    if (!ch) return;
    autoTestResultsEl.innerHTML = '<div class="test-running">Running tests...</div>';
    onRunChallengeTests?.(ch, {
      onResults: (results) => {
        renderTestResults(results);
        if (results.every((r) => r.passed)) {
          renderCurrentChallenge(false);
        }
      },
      onError: (errMsg) => {
        autoTestResultsEl.innerHTML = `<div class="test-error">❌ Runtime / Syntax Error: ${escapeHtml(errMsg)}</div>`;
      },
    });
  });

  function switchSubMode(mode) {
    activeSubMode = mode;
    applySubMode();
    if (mode === 'auto' && currentChallenges[currentChallengeIdx]) {
      onChallengeChanged?.(currentLesson, currentChallenges[currentChallengeIdx], currentChallengeIdx);
    } else if (mode === 'step' && currentTasks[currentTaskIdx]) {
      onTaskChanged?.(currentLesson, currentTasks[currentTaskIdx], currentTaskIdx);
    }
    onModeChange?.(mode);
  }

  function renderExercises(lesson, processed, state) {
    currentLesson = lesson;
    currentChallenges = getChallengesByDay(lesson.day);
    currentTasks = processed.exerciseTasks || [];
    currentState = state;
    currentChallengeIdx = 0;
    revealedHintsCount = 0;

    exercisesArticleEl.innerHTML = processed.exercisesHtml;
    enhanceCodeBlocks(exercisesArticleEl, onTryIt);

    const savedIdx = state.exerciseProgress?.[String(lesson.day)] || 0;
    currentTaskIdx = Math.max(0, Math.min(savedIdx, Math.max(0, currentTasks.length - 1)));

    const hasAuto = currentChallenges.length > 0;
    const hasDom = Boolean(DOM_TEMPLATES[lesson.day]);

    modeAutoBtn.classList.toggle('hidden', !hasAuto);
    modeDomBtn.classList.toggle('hidden', !hasDom);

    if (hasDom) {
      activeSubMode = 'dom';
    } else if (hasAuto) {
      activeSubMode = 'auto';
    } else if (currentTasks.length > 0) {
      activeSubMode = state.viewMode === 'full' ? 'full' : 'step';
    } else {
      activeSubMode = 'full';
    }

    applySubMode();
    if (hasAuto) renderCurrentChallenge(false);
    if (currentTasks.length > 0) renderCurrentTask(false);
  }

  function applySubMode() {
    modeAutoBtn.classList.toggle('active', activeSubMode === 'auto');
    modeDomBtn.classList.toggle('active', activeSubMode === 'dom');
    modeStepBtn.classList.toggle('active', activeSubMode === 'step');
    modeFullBtn.classList.toggle('active', activeSubMode === 'full');

    autoContainerEl.classList.toggle('hidden', activeSubMode !== 'auto');
    domStudioContainerEl.classList.toggle('hidden', activeSubMode !== 'dom');
    taskContainerEl.classList.toggle('hidden', activeSubMode !== 'step');
    fullContainerEl.classList.toggle('hidden', activeSubMode !== 'full');

    const showControls = activeSubMode === 'auto' || activeSubMode === 'step';
    progressWrapEl.classList.toggle('hidden', !showControls);
    taskSelectEl.classList.toggle('hidden', !showControls);
    levelBadgeEl.classList.toggle('hidden', !showControls);
    solvedSummaryEl.classList.toggle('hidden', !showControls);
  }

  function goToChallenge(index) {
    if (index < 0 || index >= currentChallenges.length) return;
    currentChallengeIdx = index;
    revealedHintsCount = 0;
    autoTestResultsEl.innerHTML = '';
    renderCurrentChallenge(true);
  }

  function renderCurrentChallenge(notifyChange = false) {
    if (!currentLesson || currentChallenges.length === 0) return;
    const ch = currentChallenges[currentChallengeIdx];
    const solvedSet = new Set(currentState.completedExercises || []);
    const solvedCount = currentChallenges.filter((c) => solvedSet.has(c.id)).length;
    const isSolved = solvedSet.has(ch.id);

    levelBadgeEl.textContent = ch.level;
    solvedSummaryEl.textContent = `${solvedCount}/${currentChallenges.length} passed`;
    autoCounterPillEl.textContent = `Challenge ${currentChallengeIdx + 1} / ${currentChallenges.length}`;
    autoTitleEl.textContent = ch.title;

    autoStatusBadgeEl.textContent = isSolved ? 'Passed' : 'Pending';
    autoStatusBadgeEl.className = `auto-status-badge ${isSolved ? 'passed' : ''}`;

    taskSelectEl.innerHTML = '';
    currentChallenges.forEach((c, i) => {
      const opt = document.createElement('option');
      opt.value = String(i);
      const mark = solvedSet.has(c.id) ? '✓ ' : '';
      opt.textContent = `${mark}${i + 1}. ${c.title}`;
      if (i === currentChallengeIdx) opt.selected = true;
      taskSelectEl.appendChild(opt);
    });

    progressWrapEl.innerHTML = '';
    currentChallenges.forEach((c, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'seg-dot';
      if (solvedSet.has(c.id)) dot.classList.add('visited');
      if (i === currentChallengeIdx) dot.classList.add('active');
      dot.title = `${c.level}: ${c.title}`;
      dot.addEventListener('click', () => goToChallenge(i));
      progressWrapEl.appendChild(dot);
    });

    autoPromptEl.innerHTML = ch.prompt;
    renderHints(ch);

    autoNavEl.innerHTML = '';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-outline';
    prevBtn.textContent = '← Previous';
    prevBtn.disabled = currentChallengeIdx === 0;
    prevBtn.addEventListener('click', () => goToChallenge(currentChallengeIdx - 1));
    autoNavEl.appendChild(prevBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn btn-primary';
    nextBtn.textContent = currentChallengeIdx < currentChallenges.length - 1 ? 'Next Challenge →' : 'More Book Tasks →';
    nextBtn.addEventListener('click', () => {
      if (currentChallengeIdx < currentChallenges.length - 1) {
        goToChallenge(currentChallengeIdx + 1);
      } else {
        switchSubMode('step');
      }
    });
    autoNavEl.appendChild(nextBtn);

    if (notifyChange) {
      onChallengeChanged?.(currentLesson, ch, currentChallengeIdx);
    }
  }

  function renderHints(ch) {
    if (!ch.hints || revealedHintsCount === 0) {
      autoHintsBox.classList.add('hidden');
      autoHintsBox.innerHTML = '';
      autoHintBtn.textContent = `Hint (0/${ch.hints?.length || 0})`;
      return;
    }
    autoHintBtn.textContent = `Hint (${revealedHintsCount}/${ch.hints.length})`;
    autoHintsBox.classList.remove('hidden');
    autoHintsBox.innerHTML = ch.hints
      .slice(0, revealedHintsCount)
      .map((h, i) => `<div class="hint-item"><strong>Hint ${i + 1}:</strong> ${escapeHtml(h)}</div>`)
      .join('');
  }

  function renderTestResults(results) {
    const passed = results.filter((r) => r.passed).length;
    const allOk = passed === results.length;
    autoTestResultsEl.innerHTML = `
      <div class="test-summary ${allOk ? 'all-pass' : 'has-fail'}">
        ${allOk ? '🎉 All tests passed! Challenge marked as solved.' : `⚠ ${passed} / ${results.length} tests passed`}
      </div>
      <div class="test-list">
        ${results
          .map(
            (r) => `
          <div class="test-row ${r.passed ? 'pass' : 'fail'}">
            <span>${r.passed ? '✅' : '❌'} <strong>${escapeHtml(r.name)}</strong></span>
            ${r.passed ? '' : `<div class="test-fail-msg">${escapeHtml(r.message)}</div>`}
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  function goToTask(index) {
    if (index < 0 || index >= currentTasks.length) return;
    currentTaskIdx = index;
    renderCurrentTask(true);
  }

  function renderCurrentTask(notifyChange = false) {
    if (!currentLesson || currentTasks.length === 0) return;

    const task = currentTasks[currentTaskIdx];
    const solvedSet = new Set(currentState.completedExercises || []);
    const solvedCount = currentTasks.filter((t) => solvedSet.has(t.id)).length;
    const isSolved = solvedSet.has(task.id);

    if (activeSubMode === 'step') {
      levelBadgeEl.textContent = task.level;
      solvedSummaryEl.textContent = `${solvedCount}/${currentTasks.length} solved`;

      taskSelectEl.innerHTML = '';
      currentTasks.forEach((t, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        const mark = solvedSet.has(t.id) ? '✓ ' : '';
        opt.textContent = `${mark}${i + 1}. ${t.level}`;
        if (i === currentTaskIdx) opt.selected = true;
        taskSelectEl.appendChild(opt);
      });

      progressWrapEl.innerHTML = '';
      currentTasks.forEach((t, i) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'seg-dot';
        if (solvedSet.has(t.id)) dot.classList.add('visited');
        if (i === currentTaskIdx) dot.classList.add('active');
        dot.title = `${t.level} — ${t.title}`;
        dot.addEventListener('click', () => goToTask(i));
        progressWrapEl.appendChild(dot);
      });
    }

    counterPillEl.textContent = `Task ${currentTaskIdx + 1} / ${currentTasks.length}`;
    taskTitleEl.textContent = `${task.level} — ${task.title}`;
    solveBtnEl.classList.toggle('completed', isSolved);
    solveBtnEl.textContent = isSolved ? '✓ Solved' : '○ Mark Solved';

    promptEl.innerHTML = task.promptHtml;
    enhanceCodeBlocks(promptEl, onTryIt);

    if (task.contextHtml) {
      contextBodyEl.innerHTML = task.contextHtml;
      enhanceCodeBlocks(contextBodyEl, onTryIt);
      contextDetailsEl.classList.remove('hidden');
    } else {
      contextBodyEl.innerHTML = '';
      contextDetailsEl.classList.add('hidden');
    }

    taskNavEl.innerHTML = '';
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'btn btn-outline';
    prevBtn.textContent = '← Previous Task';
    prevBtn.disabled = currentTaskIdx === 0;
    prevBtn.addEventListener('click', () => goToTask(currentTaskIdx - 1));
    taskNavEl.appendChild(prevBtn);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'btn btn-primary';
    nextBtn.textContent = currentTaskIdx < currentTasks.length - 1 ? 'Next Task →' : 'View All Tasks';
    if (currentTaskIdx < currentTasks.length - 1) {
      nextBtn.addEventListener('click', () => goToTask(currentTaskIdx + 1));
    } else {
      nextBtn.addEventListener('click', () => switchSubMode('full'));
    }
    taskNavEl.appendChild(nextBtn);

    if (notifyChange) {
      onTaskChanged?.(currentLesson, task, currentTaskIdx);
    }
  }

  function getActiveItemForSandbox() {
    if (activeSubMode === 'auto' && currentChallenges[currentChallengeIdx]) {
      return { kind: 'challenge', item: currentChallenges[currentChallengeIdx], idx: currentChallengeIdx };
    }
    if (activeSubMode === 'step' && currentTasks[currentTaskIdx]) {
      return { kind: 'task', item: currentTasks[currentTaskIdx], idx: currentTaskIdx };
    }
    return { kind: activeSubMode, item: null, idx: 0 };
  }

  function getSubMode() {
    return activeSubMode;
  }

  return { renderExercises, getActiveItemForSandbox, getSubMode };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
