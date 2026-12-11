export const EXERCISES_DAY_09_20 = [
  // DAY 9
  {
    id: 'day9-c1',
    day: 9,
    level: 'Level 2',
    title: 'Higher Order Functions Pipeline',
    prompt:
      'Given an array of product objects <code>[{ product, price }]</code>, write <code>totalValidPrice(products)</code> using <code>filter</code>, <code>map</code>, and <code>reduce</code> to sum the prices of products whose price is a valid positive number (ignoring strings/empty values).',
    starterCode: `const products = [\n  { product: 'banana', price: 3 },\n  { product: 'mango', price: 6 },\n  { product: 'potato', price: ' ' },\n  { product: 'avocado', price: 8 },\n  { product: 'coffee', price: 10 },\n  { product: 'tea', price: '' },\n];\n\nfunction totalValidPrice(items) {\n  \n}\n\nconsole.log(totalValidPrice(products)); // 27\n`,
    hints: [
      'Filter with typeof item.price === "number" && item.price > 0.',
      'Chain .map((i) => i.price).reduce((sum, p) => sum + p, 0).',
    ],
    solution: `const products = [\n  { product: 'banana', price: 3 },\n  { product: 'mango', price: 6 },\n  { product: 'potato', price: ' ' },\n  { product: 'avocado', price: 8 },\n  { product: 'coffee', price: 10 },\n  { product: 'tea', price: '' },\n];\n\nfunction totalValidPrice(items) {\n  return items\n    .filter((item) => typeof item.price === 'number' && !Number.isNaN(item.price) && item.price > 0)\n    .map((item) => item.price)\n    .reduce((sum, p) => sum + p, 0);\n}`,
    tests: [
      { name: 'Sums valid prices in products to 27', check: `assertEqual(totalValidPrice(products), 27);` },
      { name: 'Ignores invalid prices on custom input', check: `assertEqual(totalValidPrice([{ price: '' }, { price: 12 }, { price: -5 }, { price: 8 }]), 20);` },
    ],
  },
  {
    id: 'day9-c2',
    day: 9,
    level: 'Level 3',
    title: 'Top N Most Spoken Languages',
    prompt:
      'Write <code>mostSpokenLanguages(countries, topN)</code> that counts how many countries speak each language and returns an array of <code>{ language, count }</code> sorted descending by <code>count</code> (sliced to <code>topN</code>).',
    starterCode: `const sampleCountries = [\n  { name: 'USA', languages: ['English'] },\n  { name: 'Canada', languages: ['English', 'French'] },\n  { name: 'France', languages: ['French'] },\n  { name: 'UK', languages: ['English'] },\n];\n\nfunction mostSpokenLanguages(countries, topN) {\n  \n}\n\nconsole.log(mostSpokenLanguages(sampleCountries, 2));\n`,
    hints: [
      'Accumulate counts in an object or Map while looping over country.languages.',
      'Convert to [{ language, count }], sort((a, b) => b.count - a.count), and .slice(0, topN).',
    ],
    solution: `const sampleCountries = [\n  { name: 'USA', languages: ['English'] },\n  { name: 'Canada', languages: ['English', 'French'] },\n  { name: 'France', languages: ['French'] },\n  { name: 'UK', languages: ['English'] },\n];\n\nfunction mostSpokenLanguages(countries, topN) {\n  const counts = {};\n  for (const c of countries) {\n    for (const lang of c.languages || []) {\n      counts[lang] = (counts[lang] || 0) + 1;\n    }\n  }\n  return Object.entries(counts)\n    .map(([language, count]) => ({ language, count }))\n    .sort((a, b) => b.count - a.count)\n    .slice(0, topN);\n}`,
    tests: [
      { name: 'Returns top 2 languages sorted descending', check: `assertDeepEqual(mostSpokenLanguages(sampleCountries, 2), [{ language: 'English', count: 3 }, { language: 'French', count: 2 }]);` },
      { name: 'Respects topN = 1', check: `assertDeepEqual(mostSpokenLanguages(sampleCountries, 1), [{ language: 'English', count: 3 }]);` },
    ],
  },

  // DAY 10
  {
    id: 'day10-c1',
    day: 10,
    level: 'Level 2',
    title: 'Set Operations: Union & Intersection',
    prompt:
      'Write <code>unionSets(a, b)</code> and <code>intersectSets(a, b)</code> taking two arrays and returning sorted arrays of unique values representing their union and intersection using <code>Set</code>.',
    starterCode: `function unionSets(a, b) {\n  \n}\n\nfunction intersectSets(a, b) {\n  \n}\n`,
    hints: [
      'Union: [...new Set([...a, ...b])].sort((x, y) => x - y).',
      'Intersection: const setB = new Set(b); [...new Set(a)].filter(x => setB.has(x)).sort((x, y) => x - y).',
    ],
    solution: `function unionSets(a, b) {\n  return [...new Set([...a, ...b])].sort((x, y) => x - y);\n}\n\nfunction intersectSets(a, b) {\n  const setB = new Set(b);\n  return [...new Set(a)].filter((x) => setB.has(x)).sort((x, y) => x - y);\n}`,
    tests: [
      { name: 'unionSets([1, 2, 3], [2, 3, 4])', check: `assertDeepEqual(unionSets([1, 2, 3], [2, 3, 4]), [1, 2, 3, 4]);` },
      { name: 'intersectSets([1, 2, 2, 3], [2, 3, 4])', check: `assertDeepEqual(intersectSets([1, 2, 2, 3], [2, 3, 4]), [2, 3]);` },
    ],
  },
  {
    id: 'day10-c2',
    day: 10,
    level: 'Level 2',
    title: 'Word Frequency with Map',
    prompt:
      'Write <code>wordFrequency(words)</code> that takes an array of strings and returns a <code>Map</code> where each key is a lowercase word and its value is its occurrence count.',
    starterCode: `function wordFrequency(words) {\n  \n}\n\nconsole.log(wordFrequency(['JS', 'js', 'HTML', 'CSS', 'js']));\n`,
    hints: [
      'Create const freq = new Map();',
      'For each word, const key = word.toLowerCase(); freq.set(key, (freq.get(key) || 0) + 1);',
    ],
    solution: `function wordFrequency(words) {\n  const freq = new Map();\n  for (const w of words) {\n    const key = w.toLowerCase();\n    freq.set(key, (freq.get(key) || 0) + 1);\n  }\n  return freq;\n}`,
    tests: [
      { name: 'Returns a Map instance with accurate counts', check: `const m = wordFrequency(['JS', 'js', 'HTML']); assertTrue(m instanceof Map, 'Expected Map'); assertEqual(m.get('js'), 2); assertEqual(m.get('html'), 1);` },
    ],
  },

  // DAY 11
  {
    id: 'day11-c1',
    day: 11,
    level: 'Level 1',
    title: 'Destructuring Arrays & Objects',
    prompt:
      'Given <code>const constants = [2.72, 3.14, 9.81, 37, 100]</code> and <code>const rect = { width: 20, height: 10 }</code>, destructure <code>e, pi, gravity, humanBodyTemp, waterBoilingTemp</code> from <code>constants</code>, and destructure <code>w</code> and <code>h</code> (aliased from <code>width</code> and <code>height</code>) from <code>rect</code>.',
    starterCode: `const constants = [2.72, 3.14, 9.81, 37, 100];\nconst rect = { width: 20, height: 10 };\n\n// Destructure here\n`,
    hints: [
      'Array destructuring: const [e, pi, gravity, humanBodyTemp, waterBoilingTemp] = constants;',
      'Object aliasing: const { width: w, height: h } = rect;',
    ],
    solution: `const constants = [2.72, 3.14, 9.81, 37, 100];\nconst rect = { width: 20, height: 10 };\nconst [e, pi, gravity, humanBodyTemp, waterBoilingTemp] = constants;\nconst { width: w, height: h } = rect;`,
    tests: [
      { name: 'Destructured all 5 constants', check: `assertEqual(e, 2.72); assertEqual(pi, 3.14); assertEqual(gravity, 9.81); assertEqual(humanBodyTemp, 37); assertEqual(waterBoilingTemp, 100);` },
      { name: 'Aliased width -> w and height -> h', check: `assertEqual(w, 20); assertEqual(h, 10);` },
    ],
  },
  {
    id: 'day11-c2',
    day: 11,
    level: 'Level 3',
    title: 'Immutable Student Skill Merger (Spread)',
    prompt:
      'Write <code>addSkill(student, category, skillName)</code> that returns a <strong>new cloned</strong> student object with <code>skillName</code> added to <code>student.skills[category]</code> without mutating the original <code>student</code> object or its arrays.',
    starterCode: `const student = {\n  name: 'David',\n  skills: {\n    frontEnd: ['HTML', 'CSS'],\n    backEnd: ['Node'],\n  },\n};\n\nfunction addSkill(studentObj, category, skillName) {\n  \n}\n`,
    hints: [
      'Spread top-level studentObj, then spread studentObj.skills, then spread the target category array.',
      'Handle missing category safely with (studentObj.skills[category] || []).',
    ],
    solution: `const student = {\n  name: 'David',\n  skills: {\n    frontEnd: ['HTML', 'CSS'],\n    backEnd: ['Node'],\n  },\n};\n\nfunction addSkill(studentObj, category, skillName) {\n  return {\n    ...studentObj,\n    skills: {\n      ...studentObj.skills,\n      [category]: [...(studentObj.skills[category] || []), skillName],\n    },\n  };\n}`,
    tests: [
      { name: 'Adds React to frontEnd without mutating original', check: `const updated = addSkill(student, 'frontEnd', 'React'); assertDeepEqual(updated.skills.frontEnd, ['HTML', 'CSS', 'React']); assertDeepEqual(student.skills.frontEnd, ['HTML', 'CSS']);` },
    ],
  },

  // DAY 12
  {
    id: 'day12-c1',
    day: 12,
    level: 'Level 1',
    title: 'Validate JS Variable Names with RegEx',
    prompt:
      'Write <code>isValidVariable(name)</code> that returns <code>true</code> if <code>name</code> is a valid JS identifier (starts with letter, <code>_</code>, or <code>$</code>, followed only by letters, digits, <code>_</code>, or <code>$</code>; non-empty) and <code>false</code> otherwise.',
    starterCode: `function isValidVariable(name) {\n  \n}\n\nconsole.log(isValidVariable('first_name'), isValidVariable('1st_name'));\n`,
    hints: [
      'Anchor both ends with ^ and $.',
      'Pattern: /^[a-zA-Z_$][a-zA-Z0-9_$]*$/',
    ],
    solution: `function isValidVariable(name) {\n  return /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(name);\n}`,
    tests: [
      { name: 'Accepts valid names', check: `assertEqual(isValidVariable('first_name'), true); assertEqual(isValidVariable('$price2'), true); assertEqual(isValidVariable('_id'), true);` },
      { name: 'Rejects invalid names', check: `assertEqual(isValidVariable('1first'), false); assertEqual(isValidVariable('first-name'), false); assertEqual(isValidVariable(''), false);` },
    ],
  },
  {
    id: 'day12-c2',
    day: 12,
    level: 'Level 3',
    title: 'Clean Noise Characters with RegEx',
    prompt:
      'Write <code>cleanText(sentence)</code> that strips special noise symbols (<code>%</code>, <code>$</code>, <code>@</code>, <code>&amp;</code>, <code>#</code>, <code>;</code>, <code>!</code>) and collapses extra whitespace to single spaces (trimmed).',
    starterCode: `const dirty = '%I $am@% a %tea@cher%, &and& I lo%#ve %te@a@ching%;';\n\nfunction cleanText(sentence) {\n  \n}\n\nconsole.log(cleanText(dirty));\n`,
    hints: [
      'First replace /[%$@&#;!]/g with "".',
      'Then replace /\\s+/g with " " and .trim().',
    ],
    solution: `const dirty = '%I $am@% a %tea@cher%, &and& I lo%#ve %te@a@ching%;';\n\nfunction cleanText(sentence) {\n  return sentence.replace(/[%$@&#;!]/g, '').replace(/\\s+/g, ' ').trim();\n}`,
    tests: [
      { name: 'Cleans dirty sample sentence', check: `assertEqual(cleanText(dirty), 'I am a teacher, and I love teaching');` },
    ],
  },

  // DAY 13
  {
    id: 'day13-c1',
    day: 13,
    level: 'Level 1',
    title: 'Console Assertion & Logging Helper',
    prompt:
      'Write a function <code>auditPositiveNumbers(arr)</code> that logs each positive number with <code>console.log</code> and calls <code>console.warn</code> when encountering a non-positive number (<code>&lt;= 0</code>), then returns the count of valid positive numbers.',
    starterCode: `function auditPositiveNumbers(arr) {\n  \n}\n`,
    hints: [
      'Loop over arr; if (n > 0) { console.log(n); count++; } else { console.warn("Invalid:", n); }',
      'Return count at the end.',
    ],
    solution: `function auditPositiveNumbers(arr) {\n  let count = 0;\n  for (const n of arr) {\n    if (n > 0) {\n      console.log(n);\n      count++;\n    } else {\n      console.warn('Invalid:', n);\n    }\n  }\n  return count;\n}`,
    tests: [
      { name: 'Returns count of positive numbers', check: `assertEqual(auditPositiveNumbers([3, -1, 0, 8, 2]), 3);` },
      { name: 'Emits console output', check: `assertTrue(__getConsoleLogs().length >= 5, 'Expected console logs and warnings');` },
    ],
  },

  // DAY 14
  {
    id: 'day14-c1',
    day: 14,
    level: 'Level 1',
    title: 'Safe JSON Parse with try/catch',
    prompt:
      'Write <code>safeParseJSON(raw, fallback = null)</code> that parses a JSON string inside a <code>try...catch</code> block and returns <code>fallback</code> if parsing fails.',
    starterCode: `function safeParseJSON(raw, fallback = null) {\n  \n}\n`,
    hints: [
      'Inside try { return JSON.parse(raw); }',
      'Inside catch (err) { return fallback; }',
    ],
    solution: `function safeParseJSON(raw, fallback = null) {\n  try {\n    return JSON.parse(raw);\n  } catch {\n    return fallback;\n  }\n}`,
    tests: [
      { name: 'Parses valid JSON', check: `assertDeepEqual(safeParseJSON('{"a":1}'), { a: 1 });` },
      { name: 'Returns fallback on malformed JSON', check: `assertDeepEqual(safeParseJSON('{bad json', { ok: false }), { ok: false });` },
    ],
  },
  {
    id: 'day14-c2',
    day: 14,
    level: 'Level 2',
    title: 'Throw Custom Validation Errors',
    prompt:
      'Write <code>divide(a, b)</code> that throws a <code>TypeError</code> if either argument is not a finite number, and throws a <code>RangeError</code> if <code>b === 0</code>; otherwise returns <code>a / b</code>.',
    starterCode: `function divide(a, b) {\n  \n}\n`,
    hints: [
      'Check if (typeof a !== "number" || typeof b !== "number" || !Number.isFinite(a) || !Number.isFinite(b)) throw new TypeError(...)',
      'Check if (b === 0) throw new RangeError("Division by zero");',
    ],
    solution: `function divide(a, b) {\n  if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) {\n    throw new TypeError('Both arguments must be finite numbers');\n  }\n  if (b === 0) {\n    throw new RangeError('Cannot divide by zero');\n  }\n  return a / b;\n}`,
    tests: [
      { name: 'Divides valid numbers', check: `assertEqual(divide(10, 2), 5);` },
      { name: 'Throws RangeError on 0 divisor', check: `let caught; try { divide(10, 0); } catch (e) { caught = e; } assertTrue(caught instanceof RangeError, 'Expected RangeError');` },
      { name: 'Throws TypeError on non-number', check: `let caught; try { divide('10', 2); } catch (e) { caught = e; } assertTrue(caught instanceof TypeError, 'Expected TypeError');` },
    ],
  },

  // DAY 15
  {
    id: 'day15-c1',
    day: 15,
    level: 'Level 1',
    title: 'Class Inheritance: Animal & Dog',
    prompt:
      'Create class <code>Animal</code> with constructor <code>(name, age)</code> and method <code>describe()</code> returning <code>"${name} (${age})"</code>. Create subclass <code>Dog extends Animal</code> taking <code>(name, age, breed)</code> and adding <code>speak()</code> returning <code>"${name} says woof!"</code>.',
    starterCode: `class Animal {\n  \n}\n\nclass Dog extends Animal {\n  \n}\n`,
    hints: [
      'In Dog constructor(name, age, breed), call super(name, age) before setting this.breed = breed.',
      'Return template strings from describe() and speak().',
    ],
    solution: `class Animal {\n  constructor(name, age) {\n    this.name = name;\n    this.age = age;\n  }\n  describe() {\n    return \`\${this.name} (\${this.age})\`;\n  }\n}\n\nclass Dog extends Animal {\n  constructor(name, age, breed) {\n    super(name, age);\n    this.breed = breed;\n  }\n  speak() {\n    return \`\${this.name} says woof!\`;\n  }\n}`,
    tests: [
      { name: 'Dog inherits Animal and sets breed', check: `const d = new Dog('Rex', 4, 'Husky'); assertTrue(d instanceof Animal, 'Dog should extend Animal'); assertEqual(d.breed, 'Husky');` },
      { name: 'describe() and speak() work', check: `const d = new Dog('Rex', 4, 'Husky'); assertEqual(d.describe(), 'Rex (4)'); assertEqual(d.speak(), 'Rex says woof!');` },
    ],
  },
  {
    id: 'day15-c2',
    day: 15,
    level: 'Level 3',
    title: 'Statistics Class',
    prompt:
      'Create a <code>Statistics</code> class taking an array of numbers in its constructor, with methods <code>count()</code>, <code>sum()</code>, <code>min()</code>, <code>max()</code>, and <code>mean()</code>.',
    starterCode: `class Statistics {\n  constructor(data) {\n    this.data = data;\n  }\n  \n}\n`,
    hints: [
      'Use Math.min(...this.data) and Math.max(...this.data).',
      'mean() simply returns this.sum() / this.count().',
    ],
    solution: `class Statistics {\n  constructor(data) {\n    this.data = [...data];\n  }\n  count() { return this.data.length; }\n  sum() { return this.data.reduce((a, b) => a + b, 0); }\n  min() { return Math.min(...this.data); }\n  max() { return Math.max(...this.data); }\n  mean() { return this.sum() / this.count(); }\n}`,
    tests: [
      { name: 'Computes count, sum, min, max, mean', check: `const s = new Statistics([10, 20, 30, 40]); assertEqual(s.count(), 4); assertEqual(s.sum(), 100); assertEqual(s.min(), 10); assertEqual(s.max(), 40); assertEqual(s.mean(), 25);` },
    ],
  },

  // DAY 16
  {
    id: 'day16-c1',
    day: 16,
    level: 'Level 2',
    title: 'JSON.stringify Replacer Filter',
    prompt:
      'Write <code>serializePublicStudent(student)</code> that converts a student object to a JSON string keeping ONLY the keys <code>["firstName", "lastName", "skills"]</code> (ignoring sensitive keys like <code>password</code> or <code>email</code>).',
    starterCode: `const student = {\n  firstName: 'Asabeneh',\n  lastName: 'Yetayeh',\n  email: 'secret@mail.com',\n  password: '12345',\n  skills: ['HTML', 'CSS', 'JS'],\n};\n\nfunction serializePublicStudent(obj) {\n  \n}\n`,
    hints: [
      'JSON.stringify accepts an array of allowed keys as its second argument!',
      'Return JSON.stringify(obj, ["firstName", "lastName", "skills"]).',
    ],
    solution: `const student = {\n  firstName: 'Asabeneh',\n  lastName: 'Yetayeh',\n  email: 'secret@mail.com',\n  password: '12345',\n  skills: ['HTML', 'CSS', 'JS'],\n};\n\nfunction serializePublicStudent(obj) {\n  return JSON.stringify(obj, ['firstName', 'lastName', 'skills']);\n}`,
    tests: [
      { name: 'Only keeps public fields', check: `const parsed = JSON.parse(serializePublicStudent(student)); assertDeepEqual(parsed, { firstName: 'Asabeneh', lastName: 'Yetayeh', skills: ['HTML', 'CSS', 'JS'] });` },
    ],
  },

  // DAY 17
  {
    id: 'day17-c1',
    day: 17,
    level: 'Level 2',
    title: 'Build a Storage Wrapper Class',
    prompt:
      'Because Web Workers do not have <code>window.localStorage</code>, build an in-memory <code>MockStorage</code> class implementing the exact Web Storage API: <code>setItem(k, v)</code> (converts value to string), <code>getItem(k)</code> (returns <code>null</code> if missing), <code>removeItem(k)</code>, <code>clear()</code>, and getter <code>length</code>.',
    starterCode: `class MockStorage {\n  constructor() {\n    this.store = new Map();\n  }\n  \n}\n`,
    hints: [
      'In setItem(k, v), store String(v) under String(k).',
      'In getItem(k), return this.store.has(key) ? this.store.get(key) : null;',
    ],
    solution: `class MockStorage {\n  constructor() {\n    this.store = new Map();\n  }\n  get length() {\n    return this.store.size;\n  }\n  setItem(k, v) {\n    this.store.set(String(k), String(v));\n  }\n  getItem(k) {\n    const key = String(k);\n    return this.store.has(key) ? this.store.get(key) : null;\n  }\n  removeItem(k) {\n    this.store.delete(String(k));\n  }\n  clear() {\n    this.store.clear();\n  }\n}`,
    tests: [
      { name: 'setItem & getItem stringify values and return null if missing', check: `const ls = new MockStorage(); ls.setItem('age', 25); assertEqual(ls.getItem('age'), '25'); assertEqual(ls.getItem('missing'), null);` },
      { name: 'removeItem, clear, and length work', check: `const ls = new MockStorage(); ls.setItem('a', 1); ls.setItem('b', 2); assertEqual(ls.length, 2); ls.removeItem('a'); assertEqual(ls.length, 1); ls.clear(); assertEqual(ls.length, 0);` },
    ],
  },

  // DAY 18
  {
    id: 'day18-c1',
    day: 18,
    level: 'Level 1',
    title: 'Create & Await a Promise',
    prompt:
      'Write an async function <code>delayedDouble(num)</code> that returns a Promise resolving to <code>num * 2</code> after <code>20ms</code> if <code>typeof num === "number"</code>, or rejecting with an <code>Error("Input must be a number")</code> otherwise.',
    starterCode: `function delayedDouble(num) {\n  \n}\n`,
    hints: [
      'Return new Promise((resolve, reject) => { setTimeout(() => { ... }, 20); }).',
      'Call resolve(num * 2) or reject(new Error("Input must be a number")).',
    ],
    solution: `function delayedDouble(num) {\n  return new Promise((resolve, reject) => {\n    setTimeout(() => {\n      if (typeof num !== 'number' || Number.isNaN(num)) {\n        reject(new Error('Input must be a number'));\n      } else {\n        resolve(num * 2);\n      }\n    }, 20);\n  });\n}`,
    tests: [
      { name: 'Resolves to 14 for input 7', check: `const res = await delayedDouble(7); assertEqual(res, 14);` },
      { name: 'Rejects on non-number', check: `let failed = false; try { await delayedDouble('abc'); } catch (e) { failed = true; } assertTrue(failed, 'Expected Promise rejection');` },
    ],
  },
  {
    id: 'day18-c2',
    day: 18,
    level: 'Level 2',
    title: 'Parallel Async Tasks with Promise.all',
    prompt:
      'Write an <code>async function fetchAllIds(ids, fetcher)</code> that calls <code>fetcher(id)</code> concurrently for every id in <code>ids</code> using <code>Promise.all</code> and returns the array of results.',
    starterCode: `async function fetchAllIds(ids, fetcher) {\n  \n}\n`,
    hints: [
      'Map ids into an array of promises: ids.map((id) => fetcher(id)).',
      'Return await Promise.all(...).',
    ],
    solution: `async function fetchAllIds(ids, fetcher) {\n  return Promise.all(ids.map((id) => fetcher(id)));\n}`,
    tests: [
      { name: 'Resolves all items in order via Promise.all', check: `const res = await fetchAllIds([1, 2, 3], async (x) => x * 10); assertDeepEqual(res, [10, 20, 30]);` },
    ],
  },

  // DAY 19
  {
    id: 'day19-c1',
    day: 19,
    level: 'Level 1',
    title: 'Counter Closure with Private State',
    prompt:
      'Write a closure factory <code>createCounter(initial = 0)</code> returning an object with 3 methods: <code>increment()</code>, <code>decrement()</code>, and <code>value()</code>. The internal count variable must NOT be directly accessible as a property.',
    starterCode: `function createCounter(initial = 0) {\n  \n}\n`,
    hints: [
      'Declare let count = initial inside createCounter.',
      'Return { increment: () => ++count, decrement: () => --count, value: () => count }.',
    ],
    solution: `function createCounter(initial = 0) {\n  let count = initial;\n  return {\n    increment() { return ++count; },\n    decrement() { return --count; },\n    value() { return count; },\n  };\n}`,
    tests: [
      { name: 'Independent counters increment and decrement', check: `const c1 = createCounter(10); const c2 = createCounter(); c1.increment(); c1.increment(); c1.decrement(); assertEqual(c1.value(), 11); assertEqual(c2.value(), 0);` },
      { name: 'Internal count property is encapsulated', check: `const c = createCounter(5); assertEqual(c.count, undefined);` },
    ],
  },

  // DAY 20
  {
    id: 'day20-c1',
    day: 20,
    level: 'Level 1',
    title: 'Clean Code Refactor: Pure Function',
    prompt:
      'Refactor messy imperative code into a clean pure function <code>formatActiveUserNames(users)</code> that takes an array of <code>{ name, isActive }</code>, keeps only active users, trims & capitalizes names, and returns them sorted alphabetically without mutating input.',
    starterCode: `function formatActiveUserNames(users) {\n  \n}\n\nconst sample = [\n  { name: '  bob ', isActive: true },\n  { name: 'alice', isActive: false },\n  { name: 'charlie', isActive: true },\n];\nconsole.log(formatActiveUserNames(sample)); // ['Bob', 'Charlie']\n`,
    hints: [
      'Use .filter(u => u.isActive).map(...) and .sort().',
      'Capitalize a trimmed word: w.charAt(0).toUpperCase() + w.slice(1).toLowerCase().',
    ],
    solution: `function formatActiveUserNames(users) {\n  return users\n    .filter((u) => Boolean(u.isActive))\n    .map((u) => {\n      const clean = u.name.trim();\n      return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();\n    })\n    .sort((a, b) => a.localeCompare(b));\n}`,
    tests: [
      { name: 'Filters, trims, capitalizes, and sorts active names', check: `assertDeepEqual(formatActiveUserNames([{ name: '  bob ', isActive: true }, { name: 'alice', isActive: false }, { name: 'CHARLIE', isActive: true }]), ['Bob', 'Charlie']);` },
    ],
  },
];
