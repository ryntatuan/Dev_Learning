# Dev Learning Hub

Multi-course interactive developer learning platform built with **React 19, Vite 6, Zustand 5, Recharts, Mermaid, Pyodide WASM**, and **Supabase** (Auth, PostgreSQL Cloud Sync, Server-Authoritative XP Ledger, Daily Quests, Credits Shop, Weekly Leagues & Spaced Repetition Mistake Notebook).

## Included Courses (`client/public/courses/`)

| Course ID | Format | Runner | Content |
| :--- | :--- | :--- | :--- |
| `js-30-days` | `markdown` | `js-worker` | 30 Days Of JavaScript, 35 auto-graded challenges, 90 quizzes, 10 DOM live projects |
| `bapm-knowledge` | `structured-json` | `none` | 52 units / 191 bilingual EN/VI lessons (BABOK, PMBOK, Agile, Tech BA), Mermaid diagrams, 984 exam questions, 2,016 glossary terms |
| `python-basics` | `markdown` | `pyodide` | 16 practical Python modules (syntax, collections, sorting, OOP, file I/O, SymPy, Matplotlib, PyGame, Scrapy, DB, Flask, Git), 16 auto-graded challenges, 48 quizzes |
| `system-design` | `markdown` | `none` | Interview playbook, 12 distributed systems fundamentals, 13 visual system design case studies (22 diagrams), 78 quizzes |
| `nextjs-react` | `markdown` | `js-worker` | 14 fullstack modules (React Refresher, Routing, SSG/ISR/SSR, API Routes, MongoDB, Context, NextAuth), 14 challenges, 42 quizzes |

## Local Development

```bash
npm --prefix client install
npm run dev
```

## Cloud Sync Setup (Supabase)

Without Supabase environment variables, the app runs seamlessly in **Local Guest Mode** (`localStorage` isolated under `devHub_guest_v2`, with legacy `jsLearningHub_v1` backup import support).

### 1. Create the Supabase project & run migrations

All objects are installed in the dedicated **`dev_hub`** schema (not `public`), so this app can share one Supabase project with another app that owns `public`.

In **Supabase Dashboard → SQL Editor**, run these files **in this exact order**:

| Order | File | Creates |
| :--- | :--- | :--- |
| 1 | [`0001_core_and_stats.sql`](./supabase/migrations/0001_core_and_stats.sql) | `dev_hub.profiles`, `dev_hub.user_stats`, `dev_hub.user_course_progress`, `dev_hub.user_mistakes`, signup trigger |
| 2 | [`0002_ledger_and_shop.sql`](./supabase/migrations/0002_ledger_and_shop.sql) | `dev_hub.xp_events`, `dev_hub.daily_quests`, `dev_hub.user_inventory`, `dev_hub.user_achievements`, XP/chest/shop/quiz RPCs |
| 3 | [`0003_leagues_rollover.sql`](./supabase/migrations/0003_leagues_rollover.sql) | `dev_hub.league_weeks`, `dev_hub.weekly_leaderboard`, weekly rollover + leaderboard sync |
| 4 | [`0004_fix_rpc_and_title_guard.sql`](./supabase/migrations/0004_fix_rpc_and_title_guard.sql) | Idempotent upgrade: guarded RPCs, defaults/constraints, title trigger, badge backfill, schema grants |

- **Fresh project:** run `0001 → 0004`.
- **Already on `dev_hub`:** run `0004` again after upgrading — it is idempotent (`0004` only).
- **Previously installed an older revision into `public`:** do **not** run `0004` alone; those tables live in the wrong schema. Move or recreate them in `dev_hub` first. This repo has not shipped a production install yet, so a fresh run is the simplest path.
- Do **not** paste all files into one query; run them one by one and confirm each succeeds.
- `0004` grants `USAGE` on `dev_hub` to `authenticator`/`authenticated`/`service_role`, read access to `anon`, and table/sequence DML to `authenticated`. RLS still restricts rows.

Optional security check (runs inside `BEGIN … ROLLBACK`, safe to execute):

```sql
-- SQL Editor → run the contents of scripts/test-rls.sql
```

With the Supabase CLI instead of the SQL Editor (run `supabase init` once if the CLI asks for a config file):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

### 1b. Expose the `dev_hub` schema to the API

PostgREST only serves schemas listed in the project's exposed schemas; without this step every `.from()`/`.rpc()` call returns a 404/schema error even though the SQL ran successfully.

1. **Project Settings → API → Exposed schemas** → add `dev_hub` (keep `public`/`graphql_public` as-is) → **Save**.
2. Wait ~30 seconds, or force a reload in the SQL Editor:

```sql
ALTER ROLE authenticator SET pgrst.db_schemas = 'public, graphql_public, dev_hub';
NOTIFY pgrst, 'reload config';
```

Quick check that the API can see the schema (returns `[]`, not an error):

```bash
curl -s "https://<project-ref>.supabase.co/rest/v1/profiles?select=id&limit=1" \
  -H "apikey: <anon-public-key>" -H "Accept-Profile: dev_hub"
```

### 2. Authentication providers & URLs

1. **Authentication → Providers → Email**: enabled by default. For quick testing you may disable “Confirm email”; for production configure custom SMTP (Supabase’s default email sender is rate-limited).
2. **Google OAuth (optional):**
   - Google Cloud Console → OAuth Client (Web):
     - Authorized JavaScript origins: `http://localhost:5173`, `https://<your-domain>`
     - Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`
   - Paste Client ID / Secret into **Authentication → Providers → Google**.
3. **Authentication → URL Configuration:**
   - **Site URL:** `https://<your-domain>` (BAPM uses its own custom auth, so Supabase Auth's Site URL can belong to Dev Learning Hub).
   - **Redirect URLs:** `http://localhost:5173`, `https://<your-domain>`, and your Vercel preview domains. Both the Google button and email sign-up pass the current origin as the redirect, so every origin you use must be listed here.
   - On a shared project, add BAPM's origins too if it ever starts using Supabase Auth; until then `dev_hub` + this allow-list is enough.

The client uses PKCE (`flowType: 'pkce'`) and sends `emailRedirectTo`/`redirectTo` with the current origin, so the callback URLs above must be allow-listed.

### 3. Environment variables

Copy [`client/.env.example`](./client/.env.example) to `client/.env`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
# Schema that holds this app's tables/RPCs (migrations install into dev_hub)
VITE_SUPABASE_SCHEMA=dev_hub
```

Use the **anon public** key only. Never put the `service_role` key in the client or in `VITE_*` variables.

On Vercel: **Project → Settings → Environment Variables**, add all three variables for Production/Preview/Development, then **redeploy** (Vite inlines them at build time; changing env vars without redeploy has no effect).

### 4. Verification checklist

- Sign up / sign in → rows appear in `dev_hub.profiles` + `dev_hub.user_stats`.
- Read a theory step → `dev_hub.xp_events` gets a `step_read` row, XP/credits increase.
- Complete a lesson → `first_lesson` badge; study 2 courses → `polyglot_2`.
- Pass a quiz ≥ 80% → `quiz_pass` XP; wrong answers appear in `dev_hub.user_mistakes`.
- Claim daily chest → `dev_hub.daily_quests.chest_claimed = true`.
- Buy a title / Streak Freeze → credits deducted, `dev_hub.user_inventory` updated.
- Leaderboard shows your row; weekly rollover creates `dev_hub.league_weeks`.
- Guest → sign in → merge prompt; confirm merges courses, notes, mistakes, XP and inventory.
- Sign out A → sign in B on the same browser → A’s data is not visible.
- Deep links on Vercel (e.g. `/courses/js-30-days/lessons/day-01`) survive a refresh.

### 5. Operational notes

- All tables have RLS enabled; XP/credits/quests/inventory/achievements are server-authoritative (client SELECT-only).
- Supabase Free projects pause after inactivity; use a scheduled keep-alive ping or upgrade.
- Configure backups/retention before real users. Default auth email sending is rate-limited.

## Sharing one Supabase project with another app

Supabase Free allows **2 active projects**. This repo is designed to share a project with an app that already owns `public` (for example **BAPM Knowledge**, which uses Drizzle + custom auth and revokes `anon`/`authenticated` access to `public`).

| Layer | How this repo handles it |
| :--- | :--- |
| Postgres | Everything lives in the **`dev_hub`** schema; the other app keeps `public`. The migrations never touch `public`. |
| API | Add `dev_hub` to **Project Settings → API → Exposed schemas** (see step 1b). The client sets `db: { schema: 'dev_hub' }`, so `.from()` and `.rpc()` send `Accept-Profile: dev_hub`. |
| Grants | `0004` grants `USAGE` on `dev_hub` to `authenticator`/`authenticated`/`service_role`, read access to `anon`, plus table/sequence DML to `authenticated`. RLS still enforces per-row access. |
| Auth | `auth.users` is project-wide. BAPM uses its **own** `public.users`/`auth_sessions` and custom SMTP, so the two user pools stay separate. Dev Learning Hub users are normal Supabase Auth users. |
| Storage | Use a `dev-hub-*` bucket prefix; keep BAPM buckets separate and scope policies per bucket. |
| Quotas | A shared Free project has one 500 MB database, one set of connection/pooler limits and one egress quota. `dev_hub.xp_events` grows with activity, so monitor usage and prune/archive old events if needed. |
| Edge Functions / Realtime | Namespace function and channel names; RLS applies to both. |

Isolation rules to keep in mind:

- Never run `drop schema public` or revoke `public` grants from shared roles here; that belongs to the other app.
- Never run `supabase db reset`, `supabase migration repair --status reverted` with a reset, or any destructive `drizzle-kit push` on the shared project. Those commands can wipe the other app's `public` data.
- Take a database backup (or `pg_dump`) before applying these migrations to a project that already holds real BAPM data.
- Keep every SQL object schema-qualified (`dev_hub.profiles`, `dev_hub.award_learning_event`, …) and keep `SET search_path = dev_hub, public, pg_temp` on `SECURITY DEFINER` functions.
- The signup trigger is named `on_auth_user_created_dev_hub` so it cannot collide with the other app's trigger on `auth.users`.
- If a future migration adds a table/RPC, also add its grant (the `ALTER DEFAULT PRIVILEGES` in `0004` covers new tables/sequences automatically, but not new schemas).



## Verification & Build

```bash
npm run validate:content   # Validate manifests, markdown images, quizzes, JS challenges
npm run lint               # oxlint check
npm test                   # Vitest unit & challenge suite
npm run build              # Vite production bundle
# macOS / Linux
BAPM_SOURCE_DIR=/path/to/knowledge_base npm run etl:bapm
# Windows PowerShell
# $env:BAPM_SOURCE_DIR="D:\path\to\knowledge_base"; npm run etl:bapm
```

## Deployment (Vercel)

Configured via [`vercel.json`](./vercel.json): root directory stays at repository root (`./`), builds via `cd client && npm ci && npm run build`, outputs `client/dist`, caches `/assets/*` as `immutable`, and rewrites only explicit SPA routes (`/`, `/courses/:courseId`, `/courses/:courseId/lessons/:lessonId`, `/courses/:courseId/capstone`, `/leaderboard`, `/review`, `/profile`) to `/index.html` so deep links work on refresh while missing `/courses/*` assets return proper HTTP 404.
