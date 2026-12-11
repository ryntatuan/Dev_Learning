export const TRACKS = [
  { id: 'foundations', title: 'Track 1: Foundations (Day 01–08)' },
  { id: 'data', title: 'Track 2: Data & FP (Day 09–14)' },
  { id: 'architecture', title: 'Track 3: OOP, Storage & Async (Day 15–20)' },
  { id: 'dom', title: 'Track 4: DOM & Mini-Projects (Day 21–30)' },
];

export const LESSONS = [
  { day: 1, track: 'foundations', title: 'Introduction', keywords: 'setup node console variables comments', mdPath: './content/lessons/day-01.md', type: 'lesson' },
  { day: 2, track: 'foundations', title: 'Data Types', keywords: 'primitive string math random casting', mdPath: './content/lessons/day-02.md', type: 'lesson' },
  { day: 3, track: 'foundations', title: 'Booleans, Operators, Date', keywords: 'truthy falsy operators ternary date prompt', mdPath: './content/lessons/day-03.md', type: 'lesson' },
  { day: 4, track: 'foundations', title: 'Conditionals', keywords: 'if else switch ternary', mdPath: './content/lessons/day-04.md', type: 'lesson' },
  { day: 5, track: 'foundations', title: 'Arrays', keywords: 'array push pop shift unshift slice splice sort', mdPath: './content/lessons/day-05.md', type: 'lesson' },
  { day: 6, track: 'foundations', title: 'Loops', keywords: 'for while do-while for-of break continue', mdPath: './content/lessons/day-06.md', type: 'lesson' },
  { day: 7, track: 'foundations', title: 'Functions', keywords: 'declaration expression arrow parameters default rest', mdPath: './content/lessons/day-07.md', type: 'lesson' },
  { day: 8, track: 'foundations', title: 'Objects', keywords: 'scope object keys values entries assign hasOwnProperty', mdPath: './content/lessons/day-08.md', type: 'lesson' },

  { day: 9, track: 'data', title: 'Higher Order Functions', keywords: 'callback map filter reduce find some every sort setInterval', mdPath: './content/lessons/day-09.md', type: 'lesson' },
  { day: 10, track: 'data', title: 'Sets and Maps', keywords: 'set map unique union intersection difference', mdPath: './content/lessons/day-10.md', type: 'lesson' },
  { day: 11, track: 'data', title: 'Destructuring and Spreading', keywords: 'destructuring spread rest operator', mdPath: './content/lessons/day-11.md', type: 'lesson' },
  { day: 12, track: 'data', title: 'Regular Expressions', keywords: 'regex regexp match test replace search flags', mdPath: './content/lessons/day-12.md', type: 'lesson' },
  { day: 13, track: 'data', title: 'Console Object Methods', keywords: 'console log table warn error time group count', mdPath: './content/lessons/day-13.md', type: 'lesson' },
  { day: 14, track: 'data', title: 'Error Handling', keywords: 'try catch finally throw referenceerror syntaxerror typeerror', mdPath: './content/lessons/day-14.md', type: 'lesson' },

  { day: 15, track: 'architecture', title: 'Classes', keywords: 'oop class constructor getter setter static inheritance super', mdPath: './content/lessons/day-15.md', type: 'lesson' },
  { day: 16, track: 'architecture', title: 'JSON', keywords: 'json parse stringify reviver replacer', mdPath: './content/lessons/day-16.md', type: 'lesson' },
  { day: 17, track: 'architecture', title: 'Web Storages', keywords: 'localStorage sessionStorage setItem getItem clear', mdPath: './content/lessons/day-17.md', type: 'lesson' },
  { day: 18, track: 'architecture', title: 'Promises', keywords: 'callback promise fetch async await then catch', mdPath: './content/lessons/day-18.md', type: 'lesson' },
  { day: 19, track: 'architecture', title: 'Closures', keywords: 'closure lexical scope inner function', mdPath: './content/lessons/day-19.md', type: 'lesson' },
  { day: 20, track: 'architecture', title: 'Writing Clean Codes', keywords: 'style guide airbnb standard clean code conventions', mdPath: './content/lessons/day-20.md', type: 'lesson' },

  { day: 21, track: 'dom', title: 'DOM', keywords: 'querySelector getElementById classList textContent innerHTML', mdPath: './content/lessons/day-21.md', type: 'dom' },
  { day: 22, track: 'dom', title: 'Manipulating DOM Object', keywords: 'createElement appendChild removeChild', mdPath: './content/lessons/day-22.md', type: 'dom' },
  { day: 23, track: 'dom', title: 'Event Listeners', keywords: 'addEventListener click input change keypress', mdPath: './content/lessons/day-23.md', type: 'dom' },
  { day: 24, track: 'dom', title: 'Mini Project: Solar System', keywords: 'project gravity weight planet dom', mdPath: './content/lessons/day-24.md', type: 'project' },
  { day: 25, track: 'dom', title: 'World Countries Data Vis 1', keywords: 'project chart bar population languages countries', mdPath: './content/lessons/day-25.md', type: 'project' },
  { day: 26, track: 'dom', title: 'World Countries Data Vis 2', keywords: 'project filter search startsWith countries', mdPath: './content/lessons/day-26.md', type: 'project' },
  { day: 27, track: 'dom', title: 'Mini Project: Portfolio', keywords: 'project portfolio animation dom', mdPath: './content/lessons/day-27.md', type: 'project' },
  { day: 28, track: 'dom', title: 'Mini Project: Leaderboard', keywords: 'project leaderboard sort add delete score', mdPath: './content/lessons/day-28.md', type: 'project' },
  { day: 29, track: 'dom', title: 'Mini Project: Animating Characters', keywords: 'project animation fonts colors setInterval', mdPath: './content/lessons/day-29.md', type: 'project' },
  { day: 30, track: 'dom', title: 'Final Projects', keywords: 'final project countries search form validation regex', mdPath: './content/lessons/day-30.md', type: 'project' },
];

export function getLessonByDay(day) {
  return LESSONS.find((l) => l.day === Number(day)) || LESSONS[0];
}

export function getTrackTitle(trackId) {
  return TRACKS.find((t) => t.id === trackId)?.title || '';
}
