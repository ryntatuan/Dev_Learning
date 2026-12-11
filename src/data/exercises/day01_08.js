export const EXERCISES_DAY_01_08 = [
  // DAY 1
  {
    id: 'day1-c1',
    day: 1,
    level: 'Level 1',
    title: 'Declare Personal Variables',
    prompt:
      'Declare four variables: <code>firstName</code> (string), <code>lastName</code> (string), <code>isMarried</code> (boolean), and <code>age</code> (number). Then create <code>fullName</code> by combining <code>firstName</code> and <code>lastName</code> with a space between them.',
    starterCode: `// Declare your variables below\nlet firstName = '';\nlet lastName = '';\nlet isMarried = false;\nlet age = 0;\nlet fullName = '';\n`,
    hints: [
      'Assign non-empty strings to firstName and lastName, e.g. "Alex" and "Morgan".',
      'Combine them using template literals: `${firstName} ${lastName}` and set age > 0.',
    ],
    solution: `let firstName = 'Alex';\nlet lastName = 'Morgan';\nlet isMarried = false;\nlet age = 25;\nlet fullName = \`\${firstName} \${lastName}\`;`,
    tests: [
      { name: 'firstName is a non-empty string', check: `assertType(firstName, 'string'); assertTrue(firstName.trim().length > 0, 'firstName should not be empty');` },
      { name: 'lastName is a non-empty string', check: `assertType(lastName, 'string'); assertTrue(lastName.trim().length > 0, 'lastName should not be empty');` },
      { name: 'isMarried is a boolean', check: `assertType(isMarried, 'boolean');` },
      { name: 'age is a positive number', check: `assertType(age, 'number'); assertTrue(age > 0, 'age should be > 0');` },
      { name: 'fullName matches "firstName lastName"', check: `assertEqual(fullName, firstName + ' ' + lastName);` },
    ],
  },
  {
    id: 'day1-c2',
    day: 1,
    level: 'Level 1',
    title: 'Check Data Types with typeof',
    prompt:
      'Create a variable <code>emptyValue</code> assigned <code>null</code>, a variable <code>notAssigned</code> left <code>undefined</code>, and an array <code>typeSummary</code> containing <code>[typeof "JS", typeof 42, typeof true, typeof emptyValue, typeof notAssigned]</code>.',
    starterCode: `const emptyValue = null;\nlet notAssigned;\nconst typeSummary = [];\n`,
    hints: [
      'Remember typeof null is a famous JS quirk returning "object".',
      'Fill typeSummary with the 5 typeof expressions in exact order.',
    ],
    solution: `const emptyValue = null;\nlet notAssigned;\nconst typeSummary = [typeof 'JS', typeof 42, typeof true, typeof emptyValue, typeof notAssigned];`,
    tests: [
      { name: 'emptyValue is null', check: `assertEqual(emptyValue, null);` },
      { name: 'notAssigned is undefined', check: `assertEqual(notAssigned, undefined);` },
      { name: 'typeSummary has the exact 5 typeof strings', check: `assertDeepEqual(typeSummary, ['string', 'number', 'boolean', 'object', 'undefined']);` },
    ],
  },

  // DAY 2
  {
    id: 'day2-c1',
    day: 2,
    level: 'Level 1',
    title: 'String Manipulation Suite',
    prompt:
      'Given <code>const challenge = "30 Days Of JavaScript"</code>, create: <code>upper</code> (all uppercase), <code>wordCount</code> (number of words split by space), <code>hasScript</code> (boolean checking if it includes "Script"), and <code>replaced</code> (replace "JavaScript" with "Python").',
    starterCode: `const challenge = '30 Days Of JavaScript';\nconst upper = '';\nconst wordCount = 0;\nconst hasScript = false;\nconst replaced = '';\n`,
    hints: [
      'Use challenge.toUpperCase() and challenge.includes("Script").',
      'Use challenge.split(" ").length for wordCount and challenge.replace("JavaScript", "Python") for replaced.',
    ],
    solution: `const challenge = '30 Days Of JavaScript';\nconst upper = challenge.toUpperCase();\nconst wordCount = challenge.split(' ').length;\nconst hasScript = challenge.includes('Script');\nconst replaced = challenge.replace('JavaScript', 'Python');`,
    tests: [
      { name: 'upper is uppercase', check: `assertEqual(upper, '30 DAYS OF JAVASCRIPT');` },
      { name: 'wordCount equals 4', check: `assertEqual(wordCount, 4);` },
      { name: 'hasScript is true', check: `assertEqual(hasScript, true);` },
      { name: 'replaced swaps JavaScript for Python', check: `assertEqual(replaced, '30 Days Of Python');` },
    ],
  },
  {
    id: 'day2-c2',
    day: 2,
    level: 'Level 2',
    title: 'Extract & Sum Numbers from Sentence',
    prompt:
      'Write a function <code>calculateAnnualIncome(sentence)</code> that extracts all integer numbers from a sentence like <code>"He earns 5000 euro from salary per month, 10000 euro annual bonus, 15000 euro online courses per month."</code> and returns the total annual income (note: monthly items are multiplied by 12? Actually just sum all numbers found in the text for this exercise, e.g. <code>5000 + 10000 + 15000 = 30000</code>).',
    starterCode: `function calculateAnnualIncome(sentence) {\n  // Extract numbers using match(/\\d+/g) and sum them\n  \n}\n\nconst sample = 'He earns 5000 euro from salary per month, 10000 euro annual bonus, 15000 euro online courses per month.';\nconsole.log(calculateAnnualIncome(sample));\n`,
    hints: [
      'Use sentence.match(/\\d+/g) || [] to get an array of digit strings.',
      'Convert each string with Number(n) and add them up.',
    ],
    solution: `function calculateAnnualIncome(sentence) {\n  const nums = sentence.match(/\\d+/g) || [];\n  return nums.reduce((sum, n) => sum + Number(n), 0);\n}`,
    tests: [
      { name: 'Sums numbers in sample sentence to 30000', check: `assertEqual(calculateAnnualIncome('He earns 5000 euro from salary per month, 10000 euro annual bonus, 15000 euro online courses per month.'), 30000);` },
      { name: 'Works for custom strings', check: `assertEqual(calculateAnnualIncome('Bonus 120 and tip 30'), 150);` },
      { name: 'Returns 0 when no numbers present', check: `assertEqual(calculateAnnualIncome('No money'), 0);` },
    ],
  },

  // DAY 3
  {
    id: 'day3-c1',
    day: 3,
    level: 'Level 1',
    title: 'Triangle Area & Perimeter',
    prompt:
      'Write two functions: <code>triangleArea(base, height)</code> returning <code>0.5 * base * height</code>, and <code>trianglePerimeter(a, b, c)</code> returning <code>a + b + c</code>.',
    starterCode: `function triangleArea(base, height) {\n  \n}\n\nfunction trianglePerimeter(a, b, c) {\n  \n}\n`,
    hints: [
      'Return 0.5 * base * height inside triangleArea.',
      'Return a + b + c inside trianglePerimeter.',
    ],
    solution: `function triangleArea(base, height) {\n  return 0.5 * base * height;\n}\n\nfunction trianglePerimeter(a, b, c) {\n  return a + b + c;\n}`,
    tests: [
      { name: 'triangleArea(20, 10) === 100', check: `assertEqual(triangleArea(20, 10), 100);` },
      { name: 'triangleArea(7, 4) === 14', check: `assertEqual(triangleArea(7, 4), 14);` },
      { name: 'trianglePerimeter(5, 4, 3) === 12', check: `assertEqual(trianglePerimeter(5, 4, 3), 12);` },
    ],
  },
  {
    id: 'day3-c2',
    day: 3,
    level: 'Level 2',
    title: 'Format Date as YYYY-MM-DD HH:mm',
    prompt:
      'Write a function <code>formatTimestamp(date)</code> that accepts a <code>Date</code> object and returns a zero-padded string in <code>"YYYY-MM-DD HH:mm"</code> format (e.g. <code>"2026-01-05 09:04"</code>).',
    starterCode: `function formatTimestamp(date) {\n  // Use getFullYear, getMonth() + 1, getDate, getHours, getMinutes\n  \n}\n\nconsole.log(formatTimestamp(new Date(2026, 0, 5, 9, 4)));\n`,
    hints: [
      'Remember getMonth() is 0-indexed (0 = January), so add 1.',
      'Use String(num).padStart(2, "0") for month, day, hours, and minutes.',
    ],
    solution: `function formatTimestamp(date) {\n  const pad = (n) => String(n).padStart(2, '0');\n  const y = date.getFullYear();\n  const m = pad(date.getMonth() + 1);\n  const d = pad(date.getDate());\n  const hh = pad(date.getHours());\n  const mm = pad(date.getMinutes());\n  return \`\${y}-\${m}-\${d} \${hh}:\${mm}\`;\n}`,
    tests: [
      { name: 'Pads single-digit month, day, hour, minute', check: `assertEqual(formatTimestamp(new Date(2026, 0, 5, 9, 4)), '2026-01-05 09:04');` },
      { name: 'Handles double-digit values', check: `assertEqual(formatTimestamp(new Date(2025, 11, 25, 23, 59)), '2025-12-25 23:59');` },
    ],
  },

  // DAY 4
  {
    id: 'day4-c1',
    day: 4,
    level: 'Level 2',
    title: 'Score to Letter Grade',
    prompt:
      'Write a function <code>getGrade(score)</code> using conditionals: <code>80-100 → "A"</code>, <code>70-79 → "B"</code>, <code>60-69 → "C"</code>, <code>50-59 → "D"</code>, <code>0-49 → "F"</code>. Return <code>"Invalid"</code> if outside 0–100.',
    starterCode: `function getGrade(score) {\n  \n}\n\nconsole.log(getGrade(85), getGrade(42));\n`,
    hints: [
      'Check score < 0 || score > 100 first and return "Invalid".',
      'Then check from highest threshold down: >= 80, >= 70, >= 60, >= 50, else "F".',
    ],
    solution: `function getGrade(score) {\n  if (score < 0 || score > 100) return 'Invalid';\n  if (score >= 80) return 'A';\n  if (score >= 70) return 'B';\n  if (score >= 60) return 'C';\n  if (score >= 50) return 'D';\n  return 'F';\n}`,
    tests: [
      { name: 'A for 80 and 100', check: `assertEqual(getGrade(80), 'A'); assertEqual(getGrade(100), 'A');` },
      { name: 'B, C, D boundaries', check: `assertEqual(getGrade(75), 'B'); assertEqual(getGrade(65), 'C'); assertEqual(getGrade(50), 'D');` },
      { name: 'F for 49 and 0', check: `assertEqual(getGrade(49), 'F'); assertEqual(getGrade(0), 'F');` },
      { name: 'Invalid for out-of-range', check: `assertEqual(getGrade(-5), 'Invalid'); assertEqual(getGrade(105), 'Invalid');` },
    ],
  },
  {
    id: 'day4-c2',
    day: 4,
    level: 'Level 2',
    title: 'Season Finder (Case-Insensitive)',
    prompt:
      'Write a function <code>getSeason(month)</code> that takes a month name (any casing, e.g. <code>"September"</code> or <code>"january"</code>) and returns <code>"Autumn"</code> (Sep–Nov), <code>"Winter"</code> (Dec–Feb), <code>"Spring"</code> (Mar–May), or <code>"Summer"</code> (Jun–Aug).',
    starterCode: `function getSeason(month) {\n  \n}\n`,
    hints: [
      'Normalize input with month.trim().toLowerCase().',
      'Use a switch statement or arrays of months per season.',
    ],
    solution: `function getSeason(month) {\n  const m = String(month).trim().toLowerCase();\n  if (['september', 'october', 'november'].includes(m)) return 'Autumn';\n  if (['december', 'january', 'february'].includes(m)) return 'Winter';\n  if (['march', 'april', 'may'].includes(m)) return 'Spring';\n  if (['june', 'july', 'august'].includes(m)) return 'Summer';\n  return 'Unknown';\n}`,
    tests: [
      { name: 'Autumn months', check: `assertEqual(getSeason('September'), 'Autumn'); assertEqual(getSeason('november'), 'Autumn');` },
      { name: 'Winter months', check: `assertEqual(getSeason('DECEMBER'), 'Winter'); assertEqual(getSeason('January'), 'Winter');` },
      { name: 'Spring & Summer', check: `assertEqual(getSeason('April'), 'Spring'); assertEqual(getSeason('July'), 'Summer');` },
    ],
  },

  // DAY 5
  {
    id: 'day5-c1',
    day: 5,
    level: 'Level 1',
    title: 'Array Endpoints & Middle Item',
    prompt:
      'Write a function <code>getEdgesAndMiddle(arr)</code> that returns an object <code>{ first, middle, last }</code>. For odd lengths use the exact middle element; for even lengths use the lower-middle index <code>Math.floor((arr.length - 1) / 2)</code>. Return <code>null</code> for an empty array.',
    starterCode: `function getEdgesAndMiddle(arr) {\n  \n}\n\nconsole.log(getEdgesAndMiddle(['HTML', 'CSS', 'JS', 'React', 'Node']));\n`,
    hints: [
      'Guard if (!arr || arr.length === 0) return null;',
      'Middle index is Math.floor((arr.length - 1) / 2), last index is arr.length - 1.',
    ],
    solution: `function getEdgesAndMiddle(arr) {\n  if (!arr || arr.length === 0) return null;\n  const midIdx = Math.floor((arr.length - 1) / 2);\n  return {\n    first: arr[0],\n    middle: arr[midIdx],\n    last: arr[arr.length - 1],\n  };\n}`,
    tests: [
      { name: 'Odd-length array', check: `assertDeepEqual(getEdgesAndMiddle(['a', 'b', 'c', 'd', 'e']), { first: 'a', middle: 'c', last: 'e' });` },
      { name: 'Even-length array', check: `assertDeepEqual(getEdgesAndMiddle([10, 20, 30, 40]), { first: 10, middle: 20, last: 40 });` },
      { name: 'Empty array returns null', check: `assertEqual(getEdgesAndMiddle([]), null);` },
    ],
  },
  {
    id: 'day5-c2',
    day: 5,
    level: 'Level 3',
    title: 'Ages Stats (Min, Max, Median, Average)',
    prompt:
      'Write <code>analyzeAges(ages)</code> that takes an array of numbers, does NOT mutate the original array, and returns <code>{ min, max, median, average }</code>. For even-length arrays, median is the average of the two middle numbers.',
    starterCode: `function analyzeAges(ages) {\n  \n}\n\nconst ages = [19, 22, 19, 24, 20, 25, 26, 24, 25, 24];\nconsole.log(analyzeAges(ages));\n`,
    hints: [
      'Copy before sorting: const sorted = [...ages].sort((a, b) => a - b);',
      'For even length n, median is (sorted[n/2 - 1] + sorted[n/2]) / 2.',
    ],
    solution: `function analyzeAges(ages) {\n  const sorted = [...ages].sort((a, b) => a - b);\n  const n = sorted.length;\n  const min = sorted[0];\n  const max = sorted[n - 1];\n  const median = n % 2 === 1 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;\n  const average = sorted.reduce((s, v) => s + v, 0) / n;\n  return { min, max, median, average };\n}`,
    tests: [
      { name: 'Computes min, max, median, average accurately', check: `assertDeepEqual(analyzeAges([19, 22, 19, 24, 20, 25, 26, 24, 25, 24]), { min: 19, max: 26, median: 24, average: 22.8 });` },
      { name: 'Works on odd-length unsorted array', check: `assertDeepEqual(analyzeAges([30, 10, 20]), { min: 10, max: 30, median: 20, average: 20 });` },
      { name: 'Does not mutate input array', check: `const orig = [3, 1, 2]; analyzeAges(orig); assertDeepEqual(orig, [3, 1, 2]);` },
    ],
  },

  // DAY 6
  {
    id: 'day6-c1',
    day: 6,
    level: 'Level 1',
    title: 'Sum Evens & Odds in Range',
    prompt:
      'Write <code>sumEvensAndOdds(n)</code> that loops from <code>0</code> to <code>n</code> (inclusive) and returns an array <code>[evenSum, oddSum]</code>.',
    starterCode: `function sumEvensAndOdds(n) {\n  \n}\n\nconsole.log(sumEvensAndOdds(100)); // [2550, 2500]\n`,
    hints: [
      'Initialize evenSum = 0 and oddSum = 0.',
      'Loop i from 0 to n: if (i % 2 === 0) evenSum += i; else oddSum += i;',
    ],
    solution: `function sumEvensAndOdds(n) {\n  let evenSum = 0;\n  let oddSum = 0;\n  for (let i = 0; i <= n; i++) {\n    if (i % 2 === 0) evenSum += i;\n    else oddSum += i;\n  }\n  return [evenSum, oddSum];\n}`,
    tests: [
      { name: 'sumEvensAndOdds(100) === [2550, 2500]', check: `assertDeepEqual(sumEvensAndOdds(100), [2550, 2500]);` },
      { name: 'sumEvensAndOdds(5) === [6, 9]', check: `assertDeepEqual(sumEvensAndOdds(5), [6, 9]);` },
    ],
  },
  {
    id: 'day6-c2',
    day: 6,
    level: 'Level 2',
    title: 'Generate Random Hex Color',
    prompt:
      'Write <code>randomHexColor()</code> that uses a loop to generate and return a valid 7-character hex color string starting with <code>#</code> (e.g. <code>"#a3f10c"</code>).',
    starterCode: `function randomHexColor() {\n  const chars = '0123456789abcdef';\n  \n}\n\nconsole.log(randomHexColor());\n`,
    hints: [
      'Start with let hex = "#"; and loop 6 times.',
      'Each iteration pick chars[Math.floor(Math.random() * chars.length)].',
    ],
    solution: `function randomHexColor() {\n  const chars = '0123456789abcdef';\n  let hex = '#';\n  for (let i = 0; i < 6; i++) {\n    hex += chars[Math.floor(Math.random() * chars.length)];\n  }\n  return hex;\n}`,
    tests: [
      { name: 'Matches /^#[0-9a-f]{6}$/i', check: `const c = randomHexColor(); assertType(c, 'string'); assertTrue(/^#[0-9a-f]{6}$/i.test(c), 'Expected valid #xxxxxx hex color, got ' + c);` },
      { name: 'Produces varied colors across calls', check: `const set = new Set(Array.from({ length: 10 }, () => randomHexColor())); assertTrue(set.size > 1, 'Expected random colors');` },
    ],
  },

  // DAY 7
  {
    id: 'day7-c1',
    day: 7,
    level: 'Level 1',
    title: 'BMI Calculator & Category',
    prompt:
      'Write <code>checkBMI(weightKg, heightM)</code> that calculates <code>bmi = weightKg / (heightM * heightM)</code> and returns <code>"Underweight"</code> (&lt; 18.5), <code>"Normal weight"</code> (18.5–24.9), <code>"Overweight"</code> (25–29.9), or <code>"Obese"</code> (&gt;= 30).',
    starterCode: `function checkBMI(weightKg, heightM) {\n  \n}\n\nconsole.log(checkBMI(68, 1.75));\n`,
    hints: [
      'Compute const bmi = weightKg / (heightM * heightM);',
      'Check thresholds < 18.5, < 25, < 30, else "Obese".',
    ],
    solution: `function checkBMI(weightKg, heightM) {\n  const bmi = weightKg / (heightM * heightM);\n  if (bmi < 18.5) return 'Underweight';\n  if (bmi < 25) return 'Normal weight';\n  if (bmi < 30) return 'Overweight';\n  return 'Obese';\n}`,
    tests: [
      { name: 'Normal weight', check: `assertEqual(checkBMI(68, 1.75), 'Normal weight');` },
      { name: 'Underweight', check: `assertEqual(checkBMI(45, 1.75), 'Underweight');` },
      { name: 'Overweight & Obese', check: `assertEqual(checkBMI(85, 1.75), 'Overweight'); assertEqual(checkBMI(105, 1.75), 'Obese');` },
    ],
  },
  {
    id: 'day7-c2',
    day: 7,
    level: 'Level 2',
    title: 'Sum Arbitrary Arguments (Rest Params)',
    prompt:
      'Write a function <code>sumAll(...nums)</code> using rest parameters that accepts any number of numeric arguments and returns their sum (returning <code>0</code> if called with no arguments).',
    starterCode: `function sumAll(...nums) {\n  \n}\n\nconsole.log(sumAll(1, 2, 3, 4));\n`,
    hints: [
      'nums is already a real array inside sumAll(...nums).',
      'Use nums.reduce((acc, n) => acc + n, 0).',
    ],
    solution: `function sumAll(...nums) {\n  return nums.reduce((acc, n) => acc + n, 0);\n}`,
    tests: [
      { name: 'sumAll(1, 2, 3, 4) === 10', check: `assertEqual(sumAll(1, 2, 3, 4), 10);` },
      { name: 'sumAll() === 0', check: `assertEqual(sumAll(), 0);` },
      { name: 'Handles negative numbers', check: `assertEqual(sumAll(10, -3, 5), 12);` },
    ],
  },

  // DAY 8
  {
    id: 'day8-c1',
    day: 8,
    level: 'Level 1',
    title: 'Dog Object with Method',
    prompt:
      'Create an object <code>dog</code> with properties <code>name</code> (string), <code>legs</code> (4), <code>color</code> (string), <code>age</code> (number), and a method <code>bark()</code> that returns <code>"woof woof"</code>.',
    starterCode: `const dog = {\n  \n};\n`,
    hints: [
      'Define properties inside const dog = { name: "Buddy", legs: 4, ... }.',
      'Add bark() { return "woof woof"; }.',
    ],
    solution: `const dog = {\n  name: 'Buddy',\n  legs: 4,\n  color: 'golden',\n  age: 3,\n  bark() {\n    return 'woof woof';\n  },\n};`,
    tests: [
      { name: 'Has name, color, legs=4, age', check: `assertType(dog.name, 'string'); assertType(dog.color, 'string'); assertEqual(dog.legs, 4); assertType(dog.age, 'number');` },
      { name: 'dog.bark() returns "woof woof"', check: `assertEqual(dog.bark(), 'woof woof');` },
    ],
  },
  {
    id: 'day8-c2',
    day: 8,
    level: 'Level 2',
    title: 'Analyze Users Object',
    prompt:
      'Write <code>getTopLearner(users)</code> that takes a <code>users</code> dictionary object (like Day 8) and returns the name (key) of the user who has the <strong>most skills</strong>.',
    starterCode: `const users = {\n  Alex: { skills: ['HTML', 'CSS', 'JavaScript'], points: 30 },\n  Asab: { skills: ['HTML', 'CSS', 'JS', 'Redux', 'React', 'Node'], points: 50 },\n  Brook: { skills: ['HTML', 'CSS'], points: 50 },\n};\n\nfunction getTopLearner(usersObj) {\n  \n}\n\nconsole.log(getTopLearner(users));\n`,
    hints: [
      'Iterate over Object.entries(usersObj) to access [name, info].',
      'Track maxSkills and bestName across all entries.',
    ],
    solution: `const users = {\n  Alex: { skills: ['HTML', 'CSS', 'JavaScript'], points: 30 },\n  Asab: { skills: ['HTML', 'CSS', 'JS', 'Redux', 'React', 'Node'], points: 50 },\n  Brook: { skills: ['HTML', 'CSS'], points: 50 },\n};\n\nfunction getTopLearner(usersObj) {\n  let bestName = '';\n  let maxCount = -1;\n  for (const [name, info] of Object.entries(usersObj)) {\n    if (info.skills.length > maxCount) {\n      maxCount = info.skills.length;\n      bestName = name;\n    }\n  }\n  return bestName;\n}`,
    tests: [
      { name: 'Finds Asab in default users object', check: `assertEqual(getTopLearner(users), 'Asab');` },
      { name: 'Works for arbitrary users dictionary', check: `assertEqual(getTopLearner({ A: { skills: ['JS'] }, B: { skills: ['JS', 'TS', 'Go'] } }), 'B');` },
    ],
  },
];
