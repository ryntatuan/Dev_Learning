# Dev Learning Hub

Multi-course interactive developer learning platform built with **React 19, Vite 6, Zustand 5, Recharts, Mermaid, Pyodide WASM**, and **Supabase** (Auth, PostgreSQL Cloud Sync, Server-Authoritative XP Ledger, Daily Quests, Credits Shop, Weekly Leagues & Spaced Repetition Mistake Notebook).

## Included Courses (`client/public/courses/`)

| Course ID | Format | Runner | Content |
| :--- | :--- | :--- | :--- |
| `js-30-days` | `markdown` | `js-worker` | 30 Days Of JavaScript, 35 auto-graded challenges, 90 quizzes, 10 DOM live projects |
| `bapm-knowledge` | `structured-json` | `none` | 52 units / 191 bilingual EN/VI lessons (BABOK, PMBOK, Agile, Tech BA), Mermaid diagrams, 984 exam questions, 2,016 glossary terms |
| `python-basics` | `markdown` | `pyodide` | 3 starter Python lessons, in-browser WebAssembly runner, 3 auto-graded Python checks, 3 quizzes |
| `golang-basics` | `markdown` | `go-external` | 3 starter Go backend lessons, 3 quizzes, link to official Go Playground |

## Local Development

```bash
npm --prefix client install
npm run dev
```

To enable cloud sync, leaderboards, and daily quests, configure `client/.env`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Without Supabase env vars, the app runs seamlessly in **Local Guest Mode** (`localStorage` isolated under `devHub_guest_v2`, with legacy `jsLearningHub_v1` backup import support).

## Verification & Build

```bash
npm run validate:content   # Validate manifests, markdown images, quizzes, JS challenges
npm run lint               # oxlint check
npm test                   # Vitest unit & challenge suite
npm run build              # Vite production bundle
npm run etl:bapm           # Regenerate bapm-knowledge course data from BAPM_Knowledge
```

## Deployment (Vercel)

Configured via [`vercel.json`](./vercel.json) (`rootDirectory` stays repo root; build command runs `npm --prefix client run build`, outputs `client/dist`, with SPA rewrite excluding `/assets/*` and `/courses/*`).
