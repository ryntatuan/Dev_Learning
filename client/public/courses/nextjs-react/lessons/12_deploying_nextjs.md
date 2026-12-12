# Module 12: Building & Deploying Next.js Apps

## Standard Build vs Static Export

- **`next build && next start` (or Vercel):** Supports **everything**—SSG, ISR, SSR, `next/image`, and serverless `pages/api/` routes.
- **Static Export (`output: 'export'`):** Generates 100% static HTML/CSS/JS suitable for static hosts, but **disables** API routes, SSR, and dynamic ISR.

## Environment Variables & Secrets Hygiene

In Next.js:
- Variables prefixed with **`NEXT_PUBLIC_`** are inlined into client JavaScript bundles (safe only for public URLs/keys).
- Variables **without** `NEXT_PUBLIC_` (like `MONGODB_URI` or `NEXTAUTH_SECRET`) stay strictly server-side inside Node/serverless functions.
- Never commit `.env.local` or database passwords to GitHub—configure them in Vercel's Environment Variables dashboard!

```js
function splitEnvVars(envObj) {
  const clientSafe = {};
  const serverOnly = {};
  for (const [k, v] of Object.entries(envObj || {})) {
    if (k.startsWith('NEXT_PUBLIC_')) clientSafe[k] = v;
    else serverOnly[k] = v;
  }
  return { clientSafe, serverOnly };
}

console.log(splitEnvVars({ NEXT_PUBLIC_API: 'https://api.dev', DB_PASS: 's3cr3t' }));
```

## Exercises

### Exercise: Level 1

1. Write `splitEnvVars(envObj)` separating `NEXT_PUBLIC_*` keys from server-only secrets.
2. List three features that stop working if you switch from a Node/Vercel deployment to a purely static export.
3. Verify `.env.local` is listed in `.gitignore` before pushing to GitHub.
