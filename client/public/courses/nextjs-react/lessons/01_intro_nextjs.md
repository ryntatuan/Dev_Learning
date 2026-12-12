# Module 01: What Is Next.js & Fullstack React Architecture

## Why Next.js? Production React Framework

Standard React Single-Page Applications (SPAs) ship an empty `<div id="root"></div>` and fetch data on the client, which can hurt **SEO** and initial First Contentful Paint (FCP). **Next.js** builds directly on React and adds three core production pillars:

1. **Built-in Page Pre-Rendering (SSG / ISR / SSR):** Serves ready-to-read HTML directly from the server or CDN edge before hydrating React interactively.
2. **File-Based Routing:** Define pages and nested/dynamic routes directly inside `pages/` with zero boilerplate router configuration.
3. **Fullstack API Routes:** Write Node.js backend endpoints inside `pages/api/` alongside your React frontend inside one unified repository.

## Project Structure Overview

```bash
npx create-next-app@latest my-next-app
# Key folders in Pages Router:
# pages/         -> File-based routes + _app.js + api/
# public/        -> Static images & assets served from /
# styles/        -> Global CSS + Scoped *.module.css
```

## Comparing CSR vs Pre-Rendered HTML

```js
function classifyRenderStrategy({ seoCritical, changesEveryRequest }) {
  if (!seoCritical) return 'CSR';
  return changesEveryRequest ? 'SSR' : 'SSG';
}

console.log(classifyRenderStrategy({ seoCritical: true, changesEveryRequest: false })); // SSG
console.log(classifyRenderStrategy({ seoCritical: true, changesEveryRequest: true }));  // SSR
console.log(classifyRenderStrategy({ seoCritical: false, changesEveryRequest: true })); // CSR
```

## Exercises

### Exercise: Level 1

1. Explain why search engine crawlers benefit from server-side pre-rendered HTML compared to empty client-side SPA shells.
2. Write a pure JavaScript helper `classifyRenderStrategy({ seoCritical, changesEveryRequest })` returning `'CSR'`, `'SSR'`, or `'SSG'`.
3. Inspect a fresh Next.js repository and list the responsibilities of `pages/`, `public/`, and `styles/`.
