export const DOM_TEMPLATES = {
  21: {
    day: 21,
    title: 'DOM Selection & Live Styling',
    description: 'Practice querySelector, querySelectorAll, and dynamic styling by animating the 30DaysOfJavaScript challenge list.',
    needsCountriesData: false,
    html: `<div class="wrapper">
  <h1>30 Days Of JavaScript in <span id="year">2026</span></h1>
  <p id="clock">Loading clock...</p>
  <ul id="challenges">
    <li>30DaysOfPython Challenge Done</li>
    <li>30DaysOfJavaScript Challenge Ongoing</li>
    <li>30DaysOfReact Challenge Coming</li>
    <li>30DaysOfFullStack Challenge Coming</li>
  </ul>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #0f172a; color: #f8fafc; }
.wrapper { max-width: 520px; margin: 0 auto; text-align: center; }
#year { font-size: 2.4rem; font-weight: 800; transition: color 0.3s; }
#clock { display: inline-block; padding: 6px 14px; border-radius: 8px; font-weight: 600; }
ul { list-style: none; padding: 0; display: grid; gap: 8px; margin-top: 16px; }
li { padding: 12px; border-radius: 8px; font-weight: 600; color: #0f172a; }`,
    js: `const yearEl = document.querySelector('#year');
const clockEl = document.querySelector('#clock');
const items = document.querySelectorAll('#challenges li');

const randomHex = () => '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0');

items.forEach((li) => {
  if (li.textContent.includes('Done')) li.style.background = '#22c55e';
  else if (li.textContent.includes('Ongoing')) li.style.background = '#facc15';
  else li.style.background = '#f87171';
});

const tick = () => {
  yearEl.style.color = randomHex();
  clockEl.style.background = randomHex();
  clockEl.style.color = '#ffffff';
  clockEl.textContent = new Date().toLocaleTimeString();
};
tick();
setInterval(tick, 1000);
console.log('Styled', items.length, 'challenge items!');`,
  },

  22: {
    day: 22,
    title: 'Manipulating DOM — Number Grid Generator',
    description: 'Use document.createElement and appendChild to generate 0–50 colored by even, odd, and prime numbers.',
    needsCountriesData: false,
    html: `<h2>Number Generator (Even / Odd / Prime)</h2>
<div id="legend">
  <span class="tag even">Even</span>
  <span class="tag odd">Odd</span>
  <span class="tag prime">Prime</span>
</div>
<div id="grid"></div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #111827; color: #f3f4f6; text-align: center; }
#legend { display: flex; justify-content: center; gap: 8px; margin-bottom: 12px; }
.tag { padding: 4px 10px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; color: #111827; }
#grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; max-width: 420px; margin: 0 auto; }
.cell { padding: 12px 0; border-radius: 6px; font-weight: 700; color: #111827; }
.even { background: #4ade80; }
.odd { background: #facc15; }
.prime { background: #fb7185; }`,
    js: `const grid = document.getElementById('grid');

function isPrime(n) {
  if (n < 2) return false;
  for (let i = 2; i <= Math.sqrt(n); i++) {
    if (n % i === 0) return false;
  }
  return true;
}

for (let i = 0; i <= 50; i++) {
  const cell = document.createElement('div');
  cell.className = 'cell';
  cell.textContent = i;
  if (isPrime(i)) cell.classList.add('prime');
  else if (i % 2 === 0) cell.classList.add('even');
  else cell.classList.add('odd');
  grid.appendChild(cell);
}
console.log('Generated 51 number tiles.');`,
  },

  23: {
    day: 23,
    title: 'Event Listeners — Live Keycode & Filter',
    description: 'Practice addEventListener with keyboard events and interactive button generation.',
    needsCountriesData: false,
    html: `<div class="panel">
  <h2>Press any key (click inside preview first)</h2>
  <div id="key-box">Waiting for key...</div>
  <div id="code-box">keyCode: -</div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; display: grid; place-items: center; min-height: 85vh; margin: 0; background: #0f172a; color: #e2e8f0; }
.panel { text-align: center; }
#key-box { font-size: 2rem; font-weight: 800; padding: 18px 28px; border-radius: 12px; background: #1e293b; border: 2px solid #3b82f6; margin: 12px 0; }
#code-box { font-size: 1.2rem; color: #4ade80; font-weight: 700; }`,
    js: `const keyBox = document.getElementById('key-box');
const codeBox = document.getElementById('code-box');

document.body.addEventListener('keydown', (e) => {
  keyBox.textContent = 'You pressed: ' + (e.key === ' ' ? 'Space' : e.key);
  codeBox.textContent = 'keyCode: ' + e.keyCode + ' | code: ' + e.code;
  console.log('Key:', e.key, e.keyCode);
});`,
  },

  24: {
    day: 24,
    title: 'Mini Project: Solar System Weight Calculator',
    description: 'Calculate the weight of an object on different planets using DOM inputs and validation.',
    needsCountriesData: false,
    html: `<div class="box">
  <h2>Calculate Weight on a Planet</h2>
  <div class="controls">
    <input id="mass" type="number" placeholder="Mass in kg (e.g. 70)" value="70" />
    <select id="planet">
      <option value="3.7">Mercury</option>
      <option value="8.87">Venus</option>
      <option value="9.81" selected>Earth</option>
      <option value="1.62">Moon</option>
      <option value="3.71">Mars</option>
      <option value="24.79">Jupiter</option>
      <option value="10.44">Saturn</option>
      <option value="8.69">Uranus</option>
      <option value="11.15">Neptune</option>
    </select>
    <button id="calc-btn">Calculate Weight</button>
  </div>
  <div id="result"></div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 20px; background: #090d16; color: #f8fafc; }
.box { max-width: 520px; margin: 0 auto; text-align: center; background: #131b2e; padding: 20px; border-radius: 12px; }
.controls { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin: 16px 0; }
input, select, button { padding: 8px 12px; border-radius: 6px; border: 1px solid #334155; background: #0f172a; color: #f8fafc; }
button { background: #3b82f6; border-color: #3b82f6; font-weight: 700; cursor: pointer; }
#result { margin-top: 16px; font-size: 1.25rem; font-weight: 700; color: #38bdf8; }`,
    js: `const massInput = document.getElementById('mass');
const planetSelect = document.getElementById('planet');
const calcBtn = document.getElementById('calc-btn');
const resultEl = document.getElementById('result');

function calculate() {
  const mass = Number(massInput.value);
  if (!massInput.value || Number.isNaN(mass) || mass <= 0) {
    resultEl.textContent = 'Please enter a valid positive mass in kg.';
    return;
  }
  const gravity = Number(planetSelect.value);
  const planetName = planetSelect.options[planetSelect.selectedIndex].text;
  const weight = (mass * gravity).toFixed(2);
  resultEl.textContent = \`Weight on \${planetName}: \${weight} N\`;
  console.log(planetName, weight + ' N');
}

calcBtn.addEventListener('click', calculate);
calculate();`,
  },

  25: {
    day: 25,
    title: 'World Countries Data Visualization 1 (Bar Chart)',
    description: 'Uses countries_data.js (pre-loaded as `countries`) to render Top 10 Populated Countries and Top 10 Languages.',
    needsCountriesData: true,
    html: `<div class="vis">
  <h2>World Countries Data</h2>
  <p id="subtitle"></p>
  <div class="btns">
    <button id="pop-btn">Population</button>
    <button id="lang-btn">Languages</button>
  </div>
  <div id="chart"></div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #0f172a; color: #f1f5f9; }
.vis { max-width: 600px; margin: 0 auto; }
.btns { display: flex; gap: 8px; margin-bottom: 14px; }
button { padding: 7px 14px; border-radius: 6px; border: 0; background: #f59e0b; color: #111827; font-weight: 700; cursor: pointer; }
.row { display: grid; grid-template-columns: 130px 1fr 90px; align-items: center; gap: 10px; margin-bottom: 8px; font-size: 0.86rem; }
.bar-bg { background: #1e293b; border-radius: 4px; overflow: hidden; height: 20px; }
.bar-fill { background: #f59e0b; height: 100%; border-radius: 4px; }`,
    js: `document.getElementById('subtitle').textContent = \`Currently, we have \${countries.length} countries\`;
const chartEl = document.getElementById('chart');

function renderChart(items, maxVal) {
  chartEl.innerHTML = '';
  items.forEach(({ label, value }) => {
    const pct = ((value / maxVal) * 100).toFixed(1);
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = \`
      <span>\${label}</span>
      <div class="bar-bg"><div class="bar-fill" style="width:\${pct}%"></div></div>
      <span>\${value.toLocaleString()}</span>
    \`;
    chartEl.appendChild(row);
  });
}

function showPopulation() {
  const top10 = [...countries]
    .sort((a, b) => b.population - a.population)
    .slice(0, 10)
    .map((c) => ({ label: c.name, value: c.population }));
  renderChart(top10, top10[0].value);
}

function showLanguages() {
  const counts = {};
  countries.forEach((c) => c.languages.forEach((l) => { counts[l] = (counts[l] || 0) + 1; }));
  const top10 = Object.entries(counts)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
  renderChart(top10, top10[0].value);
}

document.getElementById('pop-btn').addEventListener('click', showPopulation);
document.getElementById('lang-btn').addEventListener('click', showLanguages);
showPopulation();`,
  },

  26: {
    day: 26,
    title: 'World Countries Data Visualization 2 (Live Search)',
    description: 'Filter 250 countries by starting letter or substring with reverse sort toggle.',
    needsCountriesData: true,
    html: `<div class="app">
  <h2>World Countries Search</h2>
  <div class="toolbar">
    <input id="search" type="search" placeholder="Search country..." />
    <button id="mode-btn">Mode: Includes</button>
    <button id="sort-btn">Sort: A→Z</button>
  </div>
  <p id="count"></p>
  <div id="grid" class="grid"></div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #0f172a; color: #f8fafc; }
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
input { flex: 1; min-width: 180px; padding: 8px 10px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #fff; }
button { padding: 8px 12px; border-radius: 6px; border: 0; background: #6366f1; color: #fff; font-weight: 600; cursor: pointer; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
.card { background: #1e293b; padding: 10px; border-radius: 8px; text-align: center; font-size: 0.86rem; font-weight: 600; border: 1px solid #334155; }`,
    js: `let startsWithMode = false;
let reverseOrder = false;

const searchInput = document.getElementById('search');
const modeBtn = document.getElementById('mode-btn');
const sortBtn = document.getElementById('sort-btn');
const countEl = document.getElementById('count');
const gridEl = document.getElementById('grid');

function render() {
  const q = searchInput.value.trim().toLowerCase();
  let filtered = countries.filter((c) => {
    const name = c.name.toLowerCase();
    return startsWithMode ? name.startsWith(q) : name.includes(q);
  });
  if (reverseOrder) filtered = [...filtered].reverse();

  countEl.textContent = \`Showing \${filtered.length} countries\`;
  gridEl.innerHTML = filtered.slice(0, 60).map((c) => \`<div class="card">\${c.name}</div>\`).join('');
}

searchInput.addEventListener('input', render);
modeBtn.addEventListener('click', () => {
  startsWithMode = !startsWithMode;
  modeBtn.textContent = startsWithMode ? 'Mode: Starts With' : 'Mode: Includes';
  render();
});
sortBtn.addEventListener('click', () => {
  reverseOrder = !reverseOrder;
  sortBtn.textContent = reverseOrder ? 'Sort: Z→A' : 'Sort: A→Z';
  render();
});
render();`,
  },

  27: {
    day: 27,
    title: 'Mini Project: Portfolio Role & Tech Animator',
    description: 'Rotate titles and technology badges smoothly with setInterval and CSS transitions.',
    needsCountriesData: false,
    html: `<div class="portfolio">
  <h1>Alex Morgan</h1>
  <div class="role-badge">I am a <span id="role"></span></div>
  <p>Building clean, accessible web experiences using modern JavaScript.</p>
  <div class="tech-line">Currently focusing on: <strong id="tech">JavaScript</strong></div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 24px; background: #0f172a; color: #f8fafc; }
.portfolio { max-width: 520px; margin: 0 auto; }
.role-badge { background: #1e293b; padding: 12px 16px; border-radius: 8px; font-size: 1.15rem; margin: 12px 0; }
#role { color: #38bdf8; font-weight: 700; }
#tech { font-size: 1.3rem; transition: color 0.3s; }`,
    js: `const roles = ['JavaScript Developer', 'UI Builder', 'Open Source Learner', 'Problem Solver'];
const techs = ['JavaScript', 'HTML5', 'CSS3', 'Web Storage', 'Async/Await'];
const colors = ['#facc15', '#38bdf8', '#4ade80', '#f472b6', '#a78bfa'];

const roleEl = document.getElementById('role');
const techEl = document.getElementById('tech');
let i = 0;

function update() {
  roleEl.textContent = roles[i % roles.length];
  techEl.textContent = techs[i % techs.length];
  techEl.style.color = colors[i % colors.length];
  i++;
}

update();
setInterval(update, 1800);`,
  },

  28: {
    day: 28,
    title: 'Mini Project: Interactive Leaderboard',
    description: 'Add players, increment/decrement scores (+5 / -5), delete entries, and auto-sort descending.',
    needsCountriesData: false,
    html: `<div class="board">
  <h2>30 Days Leaderboard</h2>
  <form id="add-form" class="form">
    <input id="name" placeholder="Player name" required />
    <input id="country" placeholder="Country" required />
    <input id="score" type="number" placeholder="Score" required />
    <button type="submit">Add Player</button>
  </form>
  <div id="list"></div>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 16px; background: #0f172a; color: #f8fafc; }
.board { max-width: 580px; margin: 0 auto; }
.form { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; }
input { flex: 1; min-width: 110px; padding: 8px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #fff; }
button { padding: 6px 10px; border-radius: 6px; border: 0; cursor: pointer; font-weight: 600; }
.form button { background: #22c55e; color: #052e16; }
.row { display: flex; justify-content: space-between; align-items: center; background: #1e293b; padding: 10px 14px; border-radius: 8px; margin-bottom: 8px; }
.actions { display: flex; gap: 6px; }
.btn-del { background: #ef4444; color: #fff; }`,
    js: `let players = [
  { id: 1, name: 'Martha Yohannes', country: 'Finland', score: 85 },
  { id: 2, name: 'David Smith', country: 'UK', score: 75 },
  { id: 3, name: 'John Doe', country: 'USA', score: 65 },
];

const listEl = document.getElementById('list');
const form = document.getElementById('add-form');

function render() {
  players.sort((a, b) => b.score - a.score);
  listEl.innerHTML = players.map((p) => \`
    <div class="row" data-id="\${p.id}">
      <div><strong>\${p.name}</strong> <small>(\${p.country})</small></div>
      <div class="actions">
        <strong>\${p.score}</strong>
        <button data-act="inc">+5</button>
        <button data-act="dec">-5</button>
        <button class="btn-del" data-act="del">✕</button>
      </div>
    </div>
  \`).join('');
}

listEl.addEventListener('click', (e) => {
  const act = e.target.dataset.act;
  if (!act) return;
  const id = Number(e.target.closest('.row').dataset.id);
  if (act === 'inc') players = players.map((p) => p.id === id ? { ...p, score: p.score + 5 } : p);
  if (act === 'dec') players = players.map((p) => p.id === id ? { ...p, score: p.score - 5 } : p);
  if (act === 'del') players = players.filter((p) => p.id !== id);
  render();
});

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('name').value.trim();
  const country = document.getElementById('country').value.trim();
  const score = Number(document.getElementById('score').value);
  if (!name || !country || Number.isNaN(score)) return;
  players.push({ id: Date.now(), name, country, score });
  form.reset();
  render();
});

render();`,
  },

  29: {
    day: 29,
    title: 'Mini Project: Animating Characters',
    description: 'Wrap every character in a <span> and animate fonts, colors, and background dynamically.',
    needsCountriesData: false,
    html: `<div id="stage">30 DAYS OF JAVASCRIPT CHALLENGE</div>`,
    css: `body { margin: 0; min-height: 85vh; display: grid; place-items: center; padding: 24px; transition: background 0.6s ease; }
#stage { font-size: 2.2rem; font-weight: 800; letter-spacing: 0.08em; text-align: center; line-height: 1.4; }`,
    js: `const stage = document.getElementById('stage');
const text = stage.textContent;
const fonts = ['Georgia, serif', 'system-ui, sans-serif', 'Courier New, monospace', 'Trebuchet MS, sans-serif'];

const randColor = () => \`hsl(\${Math.floor(Math.random() * 360)}, 85%, 62%)\`;

function animateText() {
  document.body.style.background = \`hsl(\${Math.floor(Math.random() * 360)}, 35%, 14%)\`;
  stage.style.fontFamily = fonts[Math.floor(Math.random() * fonts.length)];
  stage.innerHTML = [...text]
    .map((ch) => \`<span style="color:\${randColor()}">\${ch}</span>\`)
    .join('');
}

animateText();
setInterval(animateText, 1600);`,
  },

  30: {
    day: 30,
    title: 'Final Project: Validation & Countries Explorer',
    description: 'Combine RegEx form validation with live countries search & sorting powered by countries_data.js.',
    needsCountriesData: true,
    html: `<div class="final-grid">
  <section class="card">
    <h3>Explorer Profile Validation</h3>
    <form id="profile-form">
      <input id="uname" placeholder="Username (3-16 letters/digits)" />
      <small id="uname-err" class="err"></small>
      <input id="email" placeholder="Email (e.g. alex@dev.io)" />
      <small id="email-err" class="err"></small>
      <button type="submit">Save Explorer</button>
      <p id="form-ok" class="ok"></p>
    </form>
  </section>
  <section class="card">
    <h3>Countries Quick Filter (<span id="total">0</span>)</h3>
    <input id="filter" placeholder="Filter by name or capital..." />
    <ul id="results"></ul>
  </section>
</div>`,
    css: `body { font-family: system-ui, sans-serif; padding: 14px; background: #0f172a; color: #f8fafc; }
.final-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 14px; }
.card { background: #1e293b; padding: 14px; border-radius: 10px; }
input { width: 100%; box-sizing: border-box; padding: 8px; border-radius: 6px; border: 1px solid #334155; background: #0f172a; color: #fff; margin-top: 6px; }
button { margin-top: 10px; padding: 8px 12px; border-radius: 6px; border: 0; background: #3b82f6; color: #fff; font-weight: 700; cursor: pointer; }
.err { display: block; color: #f87171; min-height: 16px; font-size: 0.78rem; }
.ok { color: #4ade80; font-weight: 600; font-size: 0.85rem; }
ul { list-style: none; padding: 0; max-height: 180px; overflow: auto; font-size: 0.85rem; }
li { padding: 4px 0; border-bottom: 1px solid #334155; }`,
    js: `const form = document.getElementById('profile-form');
const uname = document.getElementById('uname');
const email = document.getElementById('email');
const filterInput = document.getElementById('filter');
const resultsEl = document.getElementById('results');
const totalEl = document.getElementById('total');

function validate() {
  const uOk = /^[a-zA-Z0-9_]{3,16}$/.test(uname.value.trim());
  const eOk = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email.value.trim());
  document.getElementById('uname-err').textContent = uOk ? '' : 'Must be 3-16 alphanumeric/underscore characters.';
  document.getElementById('email-err').textContent = eOk ? '' : 'Enter a valid email address.';
  return uOk && eOk;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  document.getElementById('form-ok').textContent = validate() ? 'Profile validated!' : '';
});

function renderCountries() {
  const q = filterInput.value.trim().toLowerCase();
  const list = countries.filter((c) => c.name.toLowerCase().includes(q) || (c.capital || '').toLowerCase().includes(q));
  totalEl.textContent = list.length;
  resultsEl.innerHTML = list.slice(0, 25).map((c) => \`<li><strong>\${c.name}</strong> — \${c.capital || 'N/A'}</li>\`).join('');
}

filterInput.addEventListener('input', renderCountries);
renderCountries();`,
  },
};
