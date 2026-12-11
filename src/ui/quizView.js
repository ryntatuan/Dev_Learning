import { QUIZZES } from '../data/quizzes/quizzes.js';

export function createQuizView({ onQuizCompleted }) {
  const containerEl = document.getElementById('quiz-container');

  function renderQuiz(lesson, state) {
    const questions = QUIZZES[lesson.day] || [];
    if (!containerEl) return;

    if (questions.length === 0) {
      containerEl.innerHTML = `
        <div class="empty-state-card">
          <h3>No Quiz available for Day ${lesson.day}</h3>
        </div>
      `;
      return;
    }

    const saved = state.quizScores?.[String(lesson.day)];
    let selectedAnswers = new Array(questions.length).fill(null);
    let submitted = false;

    const renderBody = () => {
      const score = questions.reduce(
        (acc, q, idx) => acc + (selectedAnswers[idx] === q.answerIndex ? 1 : 0),
        0
      );

      containerEl.innerHTML = '';

      const header = document.createElement('div');
      header.className = 'quiz-header-card';
      header.innerHTML = `
        <div>
          <span class="step-counter-pill">Quick Quiz • Day ${String(lesson.day).padStart(2, '0')}</span>
          <h2 class="step-title">${lesson.title} Knowledge Check</h2>
          <p class="quiz-sub">Test your understanding of key concepts and common JavaScript pitfalls (${questions.length} questions).</p>
        </div>
        <div class="quiz-best-badge">
          ${saved ? `Best Score: <strong>${saved.score}/${saved.total}</strong>` : 'Not attempted yet'}
        </div>
      `;
      containerEl.appendChild(header);

      questions.forEach((q, qIdx) => {
        const card = document.createElement('div');
        card.className = 'quiz-question-card';

        const qTitle = document.createElement('div');
        qTitle.className = 'quiz-q-title';
        qTitle.innerHTML = `<span class="quiz-q-num">Q${qIdx + 1}.</span> ${escapeHtml(q.question)}`;
        card.appendChild(qTitle);

        const optionsWrap = document.createElement('div');
        optionsWrap.className = 'quiz-options';

        q.options.forEach((optText, optIdx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'quiz-option-btn';
          const letter = String.fromCharCode(65 + optIdx);

          const isChosen = selectedAnswers[qIdx] === optIdx;
          const isCorrect = q.answerIndex === optIdx;

          if (!submitted && isChosen) {
            btn.classList.add('selected');
          }
          if (submitted) {
            btn.disabled = true;
            if (isCorrect) btn.classList.add('correct');
            else if (isChosen && !isCorrect) btn.classList.add('wrong');
          }

          btn.innerHTML = `<span class="opt-letter">${letter}</span><span>${escapeHtml(optText)}</span>`;
          btn.addEventListener('click', () => {
            if (submitted) return;
            selectedAnswers[qIdx] = optIdx;
            renderBody();
          });

          optionsWrap.appendChild(btn);
        });

        card.appendChild(optionsWrap);

        if (submitted) {
          const isRight = selectedAnswers[qIdx] === q.answerIndex;
          const exp = document.createElement('div');
          exp.className = `quiz-explanation ${isRight ? 'ok' : 'err'}`;
          exp.innerHTML = `<strong>${isRight ? '✅ Correct!' : '❌ Incorrect.'}</strong> ${escapeHtml(q.explanation)}`;
          card.appendChild(exp);
        }

        containerEl.appendChild(card);
      });

      const footer = document.createElement('div');
      footer.className = 'quiz-footer';

      if (!submitted) {
        const allAnswered = selectedAnswers.every((a) => a !== null);
        const submitBtn = document.createElement('button');
        submitBtn.type = 'button';
        submitBtn.className = 'btn btn-primary';
        submitBtn.textContent = allAnswered ? '✓ Submit Quiz' : `Answer all (${selectedAnswers.filter((a) => a !== null).length}/${questions.length})`;
        submitBtn.disabled = !allAnswered;
        submitBtn.addEventListener('click', () => {
          submitted = true;
          const finalScore = questions.reduce(
            (acc, q, idx) => acc + (selectedAnswers[idx] === q.answerIndex ? 1 : 0),
            0
          );
          onQuizCompleted?.(lesson.day, finalScore, questions.length);
          renderBody();
        });
        footer.appendChild(submitBtn);
      } else {
        const resultBanner = document.createElement('div');
        resultBanner.className = 'quiz-result-summary';
        const pct = Math.round((score / questions.length) * 100);
        resultBanner.innerHTML = `Score: <strong>${score} / ${questions.length}</strong> (${pct}%)`;

        const retakeBtn = document.createElement('button');
        retakeBtn.type = 'button';
        retakeBtn.className = 'btn btn-outline';
        retakeBtn.textContent = '↺ Retake Quiz';
        retakeBtn.addEventListener('click', () => {
          selectedAnswers = new Array(questions.length).fill(null);
          submitted = false;
          renderBody();
        });

        footer.appendChild(resultBanner);
        footer.appendChild(retakeBtn);
      }

      containerEl.appendChild(footer);
    };

    renderBody();
  }

  return { renderQuiz };
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
