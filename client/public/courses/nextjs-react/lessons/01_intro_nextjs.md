# What Is Next.js & Fullstack React Architecture

React alone is a UI library—it renders components in the browser, leaving routing, code splitting, SEO pre-rendering, image optimization, and backend APIs up to you. **Next.js** is the production full-stack React framework that unifies client interactivity with server-side rendering and serverless API endpoints inside a single codebase.

![Next.js Rendering Modes: SSG, ISR, SSR & CSR](images/nr-rendering-modes.svg)

## 1. Why Plain React SPAs Fall Short in Production

In a traditional Client-Side Rendered (CSR) React Single Page Application (like Create React App or plain Vite), the server returns an almost empty HTML shell:

```html
<body>
  <div id="root"></div>
  <script src="/bundle.js"></script>
</body>
```

The browser must download, parse, and execute JavaScript before fetching API data and painting visible content. That causes three major issues for public web apps:

1. **Slow First Contentful Paint (FCP):** Users on slower mobile connections stare at a blank screen or loading spinner while bundles and JSON requests finish.
2. **Search Engine & Social Preview Gaps:** Crawlers and link-preview bots (Slack, Discord, Twitter) expect complete `<title>`, `<meta>`, and semantic HTML on the very first HTTP response.
3. **Separate Backend Repository Overhead:** Even simple tasks like hiding database credentials or handling a contact form force you to maintain a separate Express/FastAPI server and CORS configuration.

## 2. The Four Core Pillars of Next.js

| Pillar | What Next.js Gives You Out of the Box | Production Payoff |
|---|---|---|
| **Built-in Pre-Rendering** | Static Generation (SSG), Incremental Static Regeneration (ISR), and Server-Side Rendering (SSR) per page | Instant HTML + SEO on first byte, followed by seamless React **hydration** |
| **File-System Routing** | Folder structure under `pages/` defines routes automatically | Zero `react-router` boilerplate, automatic per-page code splitting |
| **Full-Stack API Routes** | Node.js serverless handlers under `pages/api/` | Keep DB secrets server-side; zero CORS setup for same-origin calls |
| **Production Optimizations** | `next/image`, `next/link` prefetching, font & script optimization | Better Core Web Vitals (LCP, CLS) with minimal manual config |

> **Hydration Mental Model:** Next.js sends fully populated HTML first so the user sees content immediately. React then downloads only the JS required for that route and attaches event listeners to the existing DOM (**hydration**)—turning the static page into a full interactive SPA!

## 3. Choosing the Right Rendering Strategy

Next.js lets you mix rendering strategies **per route** inside the same application:

| Strategy | When HTML Is Built | Best Suited For | Next.js Hook (Pages Router) |
|---|---|---|---|
| **SSG (Static Site Generation)** | Once at `next build` | Marketing pages, docs, blog posts | `getStaticProps` |
| **ISR (Incremental Static Regen)** | At build + regenerated in background every `N` seconds | E-commerce catalogs, news feeds, event directories | `getStaticProps` + `revalidate` |
| **SSR (Server-Side Rendering)** | On every incoming HTTP request | Authenticated dashboards, user-specific SEO pages | `getServerSideProps` |
| **CSR (Client-Side Rendering)** | In browser after initial load | Admin tools, real-time analytics, private drawers | `useEffect` / `useSWR` |

### Try It: Rendering Strategy Classifier
Click **▶ Try it** to experiment with choosing the optimal Next.js rendering strategy based on SEO and data freshness requirements:

```javascript
function pickRenderMode({ seoCritical, personalized, updateFreqSec }) {
  if (!seoCritical) return 'CSR (useSWR / React Query)';
  if (personalized) return 'SSR (getServerSideProps)';
  if (updateFreqSec && updateFreqSec < 3600) return `ISR (revalidate: ${updateFreqSec}s)`;
  return 'SSG (getStaticProps)';
}

console.log('Landing Page:', pickRenderMode({ seoCritical: true, personalized: false }));
console.log('Event Catalog:', pickRenderMode({ seoCritical: true, personalized: false, updateFreqSec: 60 }));
console.log('Account Profile:', pickRenderMode({ seoCritical: true, personalized: true }));
console.log('Live Admin Chart:', pickRenderMode({ seoCritical: false, personalized: true }));
```

## 4. Anatomy of a Next.js Project

```bash
my-nextjs-app/
├── pages/
│   ├── _app.js          # Root wrapper (global CSS, layout, Context Providers)
│   ├── _document.js     # Custom HTML shell (<html>, <head>, portal divs)
│   ├── index.js         # Route: /
│   ├── events/[id].js   # Dynamic Route: /events/e1
│   └── api/hello.js     # Serverless API Endpoint: /api/hello
├── components/          # Reusable UI building blocks (never become routes)
├── public/              # Static assets served at / (images, favicon)
└── next.config.js       # Framework config, image domains, env overrides
```

> **Pages Router vs. App Router Note:** This curriculum teaches the battle-tested **Pages Router** (`pages/`, `getStaticProps`, `getServerSideProps`, `pages/api/`) used across millions of production apps—and every core mental model (SSG, ISR, SSR, API endpoints, hydration, middleware/auth) transfers directly to Next.js's App Router (`app/`) as well.

## Exercises

### Exercise: Level 1

1. List three concrete ways a pre-rendered Next.js page differs from a plain Vite/CRA React SPA during the initial page load.
2. Classify the ideal rendering mode (`SSG`, `ISR`, `SSR`, or `CSR`) for: (a) a public blog article, (b) a live stock portfolio dashboard behind login, (c) a product detail page whose price updates every 5 minutes.
3. Open the **Exercises → Auto-Graded Challenge** tab and implement `classifyRenderStrategy({ seoCritical, changesEveryRequest })`.
