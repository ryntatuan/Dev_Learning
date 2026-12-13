# Deploying Next.js Apps: Config, Env Vars & Vercel

Moving from `npm run dev` to production requires understanding Next.js's two build outputs, strictly separating **public vs. server-only environment variables**, optimizing bundle sizes, and configuring reliable CI/CD deployments.

## 1. Standard Build (`next build`) vs. Static Export (`output: 'export'`)

| Deployment Mode | Command / Config | What Works | What Does NOT Work |
|---|---|---|---|
| **Full-Stack Server / Vercel (Recommended)** | `next build && next start` (or Vercel zero-config) | **Everything:** SSG, ISR (`revalidate`), SSR, `pages/api/*`, `next/image`, Middleware | Requires a Node.js / Serverless host (Vercel, Netlify, Docker, Fly.io) |
| **Static HTML Export** | `output: 'export'` in `next.config.js` | Pure static SSG HTML/CSS/JS hosted on S3, GitHub Pages, or Nginx | **No** `getServerSideProps`, **no** ISR, **no** `pages/api/*`, **no** default `next/image` optimizer |

## 2. Environment Variables: Security Boundary (`NEXT_PUBLIC_`)

Next.js loads environment variables from `.env.local` (never commit `.env.local` to Git!) and your hosting dashboard (Vercel Environment Variables).

| Variable Prefix | Accessible on Server (`getStaticProps`, `pages/api/*`)? | Bundled into Client Browser JS? | Examples |
|---|---|---|---|
| **No prefix** (e.g. `MONGODB_URI`, `NEXTAUTH_SECRET`) | **Yes** | **NEVER** (safe for secrets!) | Database passwords, Stripe secret keys, SMTP credentials |
| **`NEXT_PUBLIC_`** (e.g. `NEXT_PUBLIC_API_URL`) | **Yes** | **Yes** (inlined at build time as plain text!) | Public analytics ID, public site URL, Stripe publishable key |

> **Security Trap:** Prefixing a database URL or API secret with `NEXT_PUBLIC_` immediately exposes it to every visitor via browser DevTools! Double-check `next.config.js` and `.env*` before every deploy.

## 3. Environment-Aware `next.config.js`

You can export a function `(phase) => ({ ... })` from `next.config.js` to tailor configuration between local development and production builds:

```javascript
// next.config.js
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');

module.exports = (phase) => {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    reactStrictMode: true,
    images: {
      remotePatterns: [
        { protocol: 'https', hostname: 'images.unsplash.com' },
      ],
    },
    env: {
      APP_STAGE: isDev ? 'development' : 'production',
    },
  };
};
```

## 4. Production Deployment Checklist (Vercel & Self-Hosted)

Before shipping to production, run through this five-point verification gate:

1. **Run `npm run build` locally:** Inspect the Next.js build output table—watch for `First Load JS` warnings (`> 130 KB` per route) and confirm every expected page shows `●` (SSG/ISR) vs `λ` (SSR).
2. **Audit `package.json` & Bundle Size:** Replace heavy full-library imports (`lodash`, full `prism`) with tree-shakeable ESM imports or `next/dynamic` lazy loading.
3. **Configure Production Secrets:** Set `MONGODB_URI`, `NEXTAUTH_SECRET`, and `NEXTAUTH_URL` in Vercel → Project Settings → Environment Variables (separate Staging vs. Production values!).
4. **Verify Rewrites & Custom Domains:** Configure custom domain SSL and confirm `404` / `500` error pages render cleanly.
5. **Connect Git Auto-Deploy:** Push to `main` triggers an atomic production deploy, while every Pull Request gets an isolated **Preview URL** for live QA before merging.

### Try It: Env Variable Visibility Auditor
Click **▶ Try it** to audit a simulated env object and flag any accidental secret leaks:

```javascript
function auditEnvExposure(envObj) {
  const secretPattern = /(SECRET|PASSWORD|PRIVATE|URI|KEY)/i;
  const warnings = [];
  for (const key of Object.keys(envObj)) {
    if (key.startsWith('NEXT_PUBLIC_') && secretPattern.test(key)) {
      warnings.push(`LEAK RISK: ${key} is exposed to browser bundles!`);
    }
  }
  return { safe: warnings.length === 0, warnings };
}

console.log(auditEnvExposure({ MONGODB_URI: '...', NEXT_PUBLIC_SITE_NAME: 'DevHub' }));
console.log(auditEnvExposure({ NEXT_PUBLIC_DB_SECRET: 'oops', NEXTAUTH_SECRET: 'ok' }));
```

## Exercises

### Exercise: Level 1

1. Why do `getServerSideProps` and `pages/api/*` fail if you deploy a Next.js app using `output: 'export'` to a static-only host?
2. Which environment variables should use the `NEXT_PUBLIC_` prefix and which must NEVER use it?
3. Open the **Exercises** tab and complete the Lesson 12 auto-graded challenge.
