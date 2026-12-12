# Module 07: Optimizing Next.js Apps

## Dynamic SEO Metadata with `next/head`

Import `Head` from `next/head` to inject page-specific `<title>` and `<meta name="description">` tags. Next.js automatically merges duplicate tags (preferring the innermost component's tags):

```jsx
import Head from 'next/head';

function EventPage({ event }) {
  return (
    <>
      <Head>
        <title>{event.title} | Dev Events</title>
        <meta name="description" content={event.summary} />
      </Head>
      <main>{event.title}</main>
    </>
  );
}
```

## `_app.js` vs `_document.js`

- **`pages/_app.js`:** Root React component wrapping every page—ideal for shared `<Layout>`, Context Providers, and default `<Head>` viewport tags.
- **`pages/_document.js`:** Customizes the outer HTML shell (`<Html lang="en">`, `<Head>` fonts, extra portal target `<div id="overlays" />`). Runs **server-side only**.

## Image Optimization with `next/image`

`<Image src="/images/hero.jpg" alt="Hero" width={800} height={450} />` automatically converts images to **WebP/AVIF**, generates responsive `srcset` sizes on demand, lazy-loads below the fold, and prevents Cumulative Layout Shift (CLS).

```js
function buildSeoMeta(pageTitle, description, siteName = 'Dev Events') {
  const cleanTitle = (pageTitle || '').trim();
  return {
    title: cleanTitle ? `${cleanTitle} | ${siteName}` : siteName,
    description: (description || '').trim().slice(0, 160),
  };
}
console.log(buildSeoMeta('Next.js Optimization', 'Learn Head, _document, and next/image.'));
```

## Exercises

### Exercise: Level 1

1. Write `buildSeoMeta(pageTitle, description, siteName)` capping meta descriptions cleanly to 160 characters.
2. Contrast what belongs in `pages/_app.js` vs `pages/_document.js`.
3. List three performance gains provided automatically by `next/image`.
