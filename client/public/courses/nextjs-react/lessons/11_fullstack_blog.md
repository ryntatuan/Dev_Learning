# Complete Blog Project: Markdown Posts, Portals & Contact API

Building a full-stack Developer Blog brings together every Next.js skill: reading local **Markdown files with YAML frontmatter** at build time, syntax-highlighted code blocks, optimized `next/image` inside Markdown, **React Portals** mounted in `_document.js`, and a MongoDB Contact API.

![Markdown Blog Static Pipeline & React Portals](images/nr-blog-pipeline.svg)

## 1. Parsing Local Markdown Posts with `gray-matter`

Store articles as `posts/getting-started-nextjs.md` with YAML metadata at the top:

```markdown
---
title: 'Getting Started with Next.js'
date: '2026-05-12'
image: 'getting-started.png'
excerpt: 'Build pre-rendered full-stack React apps with zero boilerplate.'
isFeatured: true
---

# Next.js Is Full-Stack React
Write standard Markdown with fenced code blocks and inline images.
```

Then build a pure Node.js helper `lib/posts-util.js` (used strictly inside `getStaticProps` and `getStaticPaths`):

```javascript
// lib/posts-util.js
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const postsDirectory = path.join(process.cwd(), 'posts');

export function getPostFiles() {
  return fs.readdirSync(postsDirectory).filter((f) => f.endsWith('.md'));
}

export function getPostData(postIdentifier) {
  const slug = postIdentifier.replace(/\.md$/, '');
  const fullPath = path.join(postsDirectory, `${slug}.md`);
  const fileContent = fs.readFileSync(fullPath, 'utf8');
  const { data, content } = matter(fileContent);

  return { slug, ...data, content };
}

export function getAllPosts() {
  return getPostFiles()
    .map((file) => getPostData(file))
    .sort((a, b) => (a.date > b.date ? -1 : 1));
}
```

## 2. Rendering Rich Markdown with Custom `next/image` & Syntax Highlighting

Pass custom component renderers into `react-markdown` so standard Markdown images upgrade automatically to optimized `<Image />` tags and code fences receive lightweight Prism highlighting:

```jsx
import ReactMarkdown from 'react-markdown';
import Image from 'next/image';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import atomDark from 'react-syntax-highlighter/dist/cjs/styles/prism/atom-dark';
import js from 'react-syntax-highlighter/dist/cjs/languages/prism/javascript';

SyntaxHighlighter.registerLanguage('js', js);

export function PostContent({ post }) {
  const customRenderers = {
    p(paragraph) {
      const { node } = paragraph;
      if (node.children[0]?.tagName === 'img') {
        const img = node.children[0];
        return (
          <div className="post-image-wrap">
            <Image
              src={`/images/posts/${post.slug}/${img.properties.src}`}
              alt={img.properties.alt || post.title}
              width={640}
              height={360}
            />
          </div>
        );
      }
      return <p>{paragraph.children}</p>;
    },
    code({ className, children }) {
      const language = (className || '').replace('language-', '');
      return (
        <SyntaxHighlighter style={atomDark} language={language}>
          {String(children).replace(/\n$/, '')}
        </SyntaxHighlighter>
      );
    },
  };

  return <ReactMarkdown components={customRenderers}>{post.content}</ReactMarkdown>;
}
```

> **Bundle Size Win:** Notice `PrismLight` + `registerLanguage('js', js)` instead of importing the full `Prism` bundle! Importing all 200+ languages bloats the client JS bundle by **> 300 KB** unnecessarily.

## 3. Mounting Toast Notifications via React Portals (`createPortal`)

For accessible overlays/toasts that escape `overflow: hidden` parent containers and sit cleanly at the top level of `<body>`:

1. Add `<div id="notifications" />` inside `pages/_document.js`.
2. Portal your `<Notification />` component directly into that DOM node:

```jsx
import ReactDOM from 'react-dom';

export default function Notification({ title, message, status }) {
  if (typeof document === 'undefined') return null; // SSR safety guard!
  return ReactDOM.createPortal(
    <aside role="status" className={`toast toast-${status}`}>
      <h2>{title}</h2>
      <p>{message}</p>
    </aside>,
    document.getElementById('notifications')
  );
}
```

### Try It: Frontmatter Parser & Post Sorter
Run a lightweight frontmatter extractor and chronological post sorter in the Playground:

```javascript
function sortFeaturedPosts(posts) {
  return [...posts]
    .filter((p) => p.isFeatured)
    .sort((a, b) => b.date.localeCompare(a.date));
}

const posts = [
  { slug: 'ssr-deep-dive', date: '2026-02-10', isFeatured: true },
  { slug: 'draft-notes', date: '2026-05-01', isFeatured: false },
  { slug: 'isr-guide', date: '2026-04-18', isFeatured: true },
];

console.log(sortFeaturedPosts(posts));
```

## Exercises

### Exercise: Level 1

1. Why should `PrismLight` + `registerLanguage(...)` be used instead of importing the default `Prism` highlighter in Next.js client bundles?
2. Why does `ReactDOM.createPortal(..., document.getElementById('notifications'))` need a `typeof document === 'undefined'` guard (or `useEffect` mount check) in Next.js?
3. Open the **Exercises** tab and complete the Lesson 11 auto-graded challenge.
