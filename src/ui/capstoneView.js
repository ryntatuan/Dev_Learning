const CAPSTONE_STAGES = [
  {
    id: 'stage-1',
    title: 'Stage 1: Data Foundations & Country Utilities',
    days: 'Days 01–08',
    jumpDay: 5,
    summary: 'Build pure JS functions reading countries_data.js: total world population, currency filter, formatted numbers, and search by name.',
    tasks: [
      { id: 'cap-1-1', label: 'Write totalWorldPopulation(countries) using loops' },
      { id: 'cap-1-2', label: 'Filter countries using Euro or a given currency' },
      { id: 'cap-1-3', label: 'Format population numbers cleanly (e.g. 1,377,422,166)' },
    ],
  },
  {
    id: 'stage-2',
    title: 'Stage 2: Analytics with HOF, Set, Map & RegEx',
    days: 'Days 09–14',
    jumpDay: 9,
    summary: 'Upgrade logic with map/filter/reduce, count top 10 languages with Map, search with RegEx, and guard missing capital/currency fields with try/catch.',
    tasks: [
      { id: 'cap-2-1', label: 'Compute Top 10 most populated countries via sort + slice' },
      { id: 'cap-2-2', label: 'Compute Top 10 spoken languages using Map/Set' },
      { id: 'cap-2-3', label: 'Implement RegEx search (startsWith vs includes, case-insensitive)' },
    ],
  },
  {
    id: 'stage-3',
    title: 'Stage 3: OOP Models, Storage & Async API',
    days: 'Days 15–20',
    jumpDay: 18,
    summary: 'Create CountryManager & QuizEngine classes, persist Favorites & Leaderboard in localStorage, fetch live weather/country APIs with local fallback, and write a closure debounce.',
    tasks: [
      { id: 'cap-3-1', label: 'Design CountryManager & QuizEngine classes' },
      { id: 'cap-3-2', label: 'Persist Favorites & Personal Notes in localStorage' },
      { id: 'cap-3-3', label: 'Add async fetch with try/catch fallback + closure debounce(fn, 300)' },
    ],
  },
  {
    id: 'stage-4',
    title: 'Stage 4: Explorer UI & Interactive Bar Charts',
    days: 'Days 21–26',
    jumpDay: 25,
    summary: 'Render country cards with favorite stars, live debounced search, sort buttons, detail modal, and Population/Languages horizontal bar chart.',
    tasks: [
      { id: 'cap-4-1', label: 'Render country cards grid using Event Delegation' },
      { id: 'cap-4-2', label: 'Switch between Top 10 Population & Top 10 Languages Bar Chart' },
      { id: 'cap-4-3', label: 'Open Country Detail modal with notes & live info' },
    ],
  },
  {
    id: 'stage-5',
    title: 'Stage 5: Geography Quiz & Persistent Leaderboard',
    days: 'Days 27–29',
    jumpDay: 28,
    summary: 'Build a timed multiple-choice Geography Quiz ("What is the capital of X?") with combo scoring and a sorted Leaderboard saved to localStorage.',
    tasks: [
      { id: 'cap-5-1', label: 'Implement 4-option Capital Quiz with countdown timer (clearInterval safe)' },
      { id: 'cap-5-2', label: 'Save & sort player scores in Leaderboard' },
    ],
  },
  {
    id: 'stage-6',
    title: 'Stage 6: Custom Country Form Validation & Clean Code Polish',
    days: 'Day 30',
    jumpDay: 30,
    summary: 'Add a real-time RegEx-validated form ("Contribute Custom Country / Explorer Profile"), refactor duplicate helpers, and verify zero console errors.',
    tasks: [
      { id: 'cap-6-1', label: 'Validate name, email, population > 0, and flag URL with RegEx' },
      { id: 'cap-6-2', label: 'Refactor functions and clean up console warnings' },
    ],
  },
];

export function createCapstoneView({ onToggleMilestone, onJumpToDay }) {
  const containerEl = document.getElementById('capstone-container');

  function render(state) {
    if (!containerEl) return;

    const milestones = state.capstoneMilestones || {};
    const allTasks = CAPSTONE_STAGES.flatMap((s) => s.tasks);
    const doneCount = allTasks.filter((t) => milestones[t.id]).length;
    const pct = Math.round((doneCount / allTasks.length) * 100);

    containerEl.innerHTML = '';

    const hero = document.createElement('div');
    hero.className = 'capstone-hero';
    hero.innerHTML = `
      <div>
        <span class="step-counter-pill">Capstone Portfolio Project</span>
        <h2 class="step-title">🏆 World Explorer & Quiz Hub</h2>
        <p class="quiz-sub">Apply every stage of 30 Days Of JavaScript into one cohesive portfolio application using <code>countries_data.js</code>.</p>
      </div>
      <div class="capstone-progress-box">
        <div class="capstone-pct">${doneCount}/${allTasks.length} milestones (${pct}%)</div>
        <div class="progress-bar-track" style="width: 180px;">
          <div class="progress-bar-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
    containerEl.appendChild(hero);

    const grid = document.createElement('div');
    grid.className = 'capstone-grid';

    CAPSTONE_STAGES.forEach((stage) => {
      const stageDone = stage.tasks.filter((t) => milestones[t.id]).length;
      const card = document.createElement('div');
      card.className = 'capstone-card';

      const head = document.createElement('div');
      head.className = 'capstone-card-head';
      head.innerHTML = `
        <div>
          <span class="track-pill">${stage.days}</span>
          <h3>${stage.title}</h3>
        </div>
        <span class="badge-muted">${stageDone}/${stage.tasks.length}</span>
      `;
      card.appendChild(head);

      const desc = document.createElement('p');
      desc.className = 'capstone-desc';
      desc.textContent = stage.summary;
      card.appendChild(desc);

      const list = document.createElement('div');
      list.className = 'capstone-checklist';

      stage.tasks.forEach((task) => {
        const label = document.createElement('label');
        label.className = `capstone-item${milestones[task.id] ? ' done' : ''}`;

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = Boolean(milestones[task.id]);
        cb.addEventListener('change', () => {
          onToggleMilestone?.(task.id, cb.checked);
        });

        const span = document.createElement('span');
        span.textContent = task.label;

        label.appendChild(cb);
        label.appendChild(span);
        list.appendChild(label);
      });

      card.appendChild(list);

      const foot = document.createElement('div');
      foot.className = 'capstone-card-foot';
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'btn btn-outline btn-sm';
      jumpBtn.textContent = `Open Day ${String(stage.jumpDay).padStart(2, '0')} →`;
      jumpBtn.addEventListener('click', () => onJumpToDay?.(stage.jumpDay));
      foot.appendChild(jumpBtn);
      card.appendChild(foot);

      grid.appendChild(card);
    });

    containerEl.appendChild(grid);
  }

  return { render };
}
