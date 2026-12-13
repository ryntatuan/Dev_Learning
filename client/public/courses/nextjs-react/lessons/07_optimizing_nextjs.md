# Optimizing Next.js Apps: Head, _app, _document & next/image

Fast pre-rendering alone is only half the performance equation. Unoptimized 4 MB hero PNGs, missing `<meta>` tags, and layout shifts (CLS) ruin Core Web Vitals and search rankings. Next.js provides four targeted primitives to polish SEO and rendering performance.

## 1. Dynamic SEO Metadata with `next/head`

Import `Head` from `next/head` in any page or component to inject `<title>`, `<meta description>`, and Open Graph tags directly into the pre-rendered HTML `<head>`:

```jsx
import Head from 'next/head';

export default function EventDetailPage({ event }) {
  return (
    <>
      <Head>
        <title>{event.title} | DevEvents</title>
        <meta name="description" content={event.summary} />
        <meta property="og:title" content={event.title} />
        <meta property="og:image" content={event.imageUrl} />
      </Head>
      <article>
        <h1>{event.title}</h1>
        <p>{event.description}</p>
      </article>
    </>
  );
}
```

> **Deduplication Key Rule:** Put a default `<title>` and `<meta name="viewport">` inside `pages/_app.js`. Give any overridable `<meta>` tag a unique `key` prop (e.g., `<meta name="description" key="desc" ... />`) so page-level tags cleanly replace global defaults instead of duplicating them!

## 2. `_app.js` vs. `_document.js` — Never Confuse Them!

| File | Runs Where? | Purpose | What Belongs Here |
|---|---|---|---|
| **`pages/_app.js`** | Server **and** Browser (every page & navigation) | Root React application wrapper | Global CSS imports, `<Layout>`, React Context Providers, shared default `<Head>` |
| **`pages/_document.js`** | **Server-only** (initial HTML document render) | Customize outer `<html>` and `<body>` markup | `<Html lang="en">`, Google Fonts `<link>`, custom portal mount `<div id="overlays" />` |

```jsx
// pages/_document.js
import Document, { Html, Head, Main, NextScript } from 'next/document';

export default class MyDocument extends Document {
  render() {
    return (
      <Html lang="en">
        <Head />
        <body>
          <div id="notifications" />
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
```

> **Important Constraint:** Never put React hooks (`useState`, `useEffect`) or event listeners inside `_document.js`—it only renders the static HTML shell on the server and never hydrates on the client!

## 3. Automatic Image Optimization with `next/image`

Replacing raw `<img src="/hero.jpg" />` with `next/image` automatically unlocks four production wins:

1. **Modern Format Conversion:** Serves AVIF or WebP automatically when supported by the visitor's browser (often 60–80% smaller than JPEG/PNG).
2. **Responsive Sizing (`srcset`):** Never sends a 2400px desktop photo to a 390px mobile screen.
3. **Zero Cumulative Layout Shift (CLS):** Requiring `width` and `height` (or `fill` inside a sized container) reserves exact aspect-ratio space before the image downloads.
4. **Native Lazy Loading:** Defers off-screen images automatically (add `priority` on the above-the-fold hero LCP image so it loads immediately!).

```jsx
import Image from 'next/image';

export function EventBanner({ src, title }) {
  return (
    <Image
      src={src}
      alt={title}
      width={740}
      height={420}
      priority
      sizes="(max-width: 768px) 100vw, 740px"
    />
  );
}
```

### Try It: SEO Head Metadata Builder
Test building clean, length-capped SEO metadata with fallback defaults right in the Playground:

```javascript
function buildPageMeta({ title, description, siteName = 'DevEvents' }) {
  const cleanTitle = title ? `${title.trim()} | ${siteName}` : siteName;
  const cleanDesc = (description || 'Discover developer conferences and workshops.')
    .trim()
    .slice(0, 155);
  return { title: cleanTitle, description: cleanDesc };
}

console.log(buildPageMeta({ title: 'Next.js Summit', description: 'Hands-on full-stack React talks.' }));
console.log(buildPageMeta({}));
```

## Exercises

### Exercise: Level 1

1. Explain the exact difference between `pages/_app.js` and `pages/_document.js`. Where should `<div id="notifications" />` live, and where should `<ThemeProvider>` live?
2. Why should you add the `priority` prop to an above-the-fold hero `<Image>` while omitting it on gallery cards below the fold?
3. Open the **Exercises** tab and complete the Lesson 07 auto-graded challenge.
