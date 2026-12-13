# Pages & File-Based Routing (Static, Dynamic, Catch-All & 404)

In standard React, you configure routes manually in JavaScript (`<Routes><Route path="..." /></Routes>`). Next.js replaces manual route tables with **File-System Routing**: every file exported inside `pages/` automatically maps to a URL route with automatic per-page code splitting.

![File-System Routing: Static, Dynamic, Catch-All & API](images/nr-file-routing.svg)

## 1. Route File Conventions & Precedence

| File Path in `pages/` | Matched URL Examples | `router.query` Value |
|---|---|---|
| `pages/index.js` | `/` | `{}` |
| `pages/about.js` | `/about` | `{}` |
| `pages/events/index.js` | `/events` | `{}` |
| `pages/events/[eventId].js` | `/events/e1`, `/events/summit-2026` | `{ eventId: 'e1' }` |
| `pages/clients/[id]/[projectId].js` | `/clients/acme/web-redesign` | `{ id: 'acme', projectId: 'web-redesign' }` |
| `pages/blog/[...slug].js` | `/blog/2026/05/nextjs-routing` | `{ slug: ['2026', '05', 'nextjs-routing'] }` |
| `pages/docs/[[...slug]].js` | `/docs` **and** `/docs/api/auth` | `{}` or `{ slug: ['api', 'auth'] }` |
| `pages/404.js` | Any unmatched route | Custom static 404 page |

> **Resolution Priority:** Next.js always prioritizes **more specific routes first**:
> 1. Predefined static routes (`pages/events/featured.js`)
> 2. Dynamic single-segment routes (`pages/events/[id].js`)
> 3. Catch-all routes (`pages/events/[...slug].js`)

## 2. Reading Dynamic & Catch-All Parameters with `useRouter`

```jsx
// pages/blog/[...slug].js
import { useRouter } from 'next/router';

export default function BlogCatchAllPage() {
  const router = useRouter();
  const segments = router.query.slug; // undefined on initial static shell, then string[]

  if (!segments) {
    return <p>Loading route parameters...</p>;
  }

  return (
    <main>
      <h1>Blog Path Segments</h1>
      <p>Matched: /{segments.join('/')}</p>
    </main>
  );
}
```

### Try It: Catch-All URL Segment Parser
Click **▶ Try it** to test how Next.js splits catch-all paths into clean segment arrays:

```javascript
function parseCatchAllSegments(pathname, prefix = '/blog/') {
  if (!pathname.startsWith(prefix)) return [];
  return pathname
    .slice(prefix.length)
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
}

console.log(parseCatchAllSegments('/blog/2026/12/routing', '/blog/'));
console.log(parseCatchAllSegments('/events/2026/05/', '/events/'));
console.log(parseCatchAllSegments('/about', '/blog/'));
```

## 3. Client-Side Navigation (`next/link`) vs. Programmatic Routing

Never use raw `<a href="/about">` tags for internal navigation! Raw anchor tags force a **full browser reload**, destroying React state and re-downloading every asset.

### Declarative Navigation with `next/link`
```jsx
import Link from 'next/link';

export function ClientList({ clients }) {
  return (
    <ul>
      {clients.map((client) => (
        <li key={client.id}>
          {/* String href or structured URL object */}
          <Link href={{ pathname: '/clients/[id]', query: { id: client.id } }}>
            {client.name}
          </Link>
        </li>
      ))}
    </ul>
  );
}
```
When a `<Link>` enters the viewport in production, Next.js automatically **prefetches** the target page's JS bundle and static JSON in the background so clicking feels instantaneous!

### Programmatic Navigation (`router.push` vs. `router.replace`)
```jsx
import { useRouter } from 'next/router';

export function QuickJumpButton({ clientId }) {
  const router = useRouter();

  function handleNavigate() {
    // push() adds a history entry; replace() overwrites current entry (great after login/checkout)
    router.push({
      pathname: '/clients/[id]/[projectId]',
      query: { id: clientId, projectId: 'roadmap' },
    });
  }

  return <button onClick={handleNavigate}>Open Roadmap</button>;
}
```

## 4. Custom 404 Pages & Helper Folder Discipline

- Create `pages/404.js` to replace the default Next.js 404 screen—Next.js statically generates it at build time for zero server cost.
- **Keep reusable components outside `pages/`!** Putting `Button.js` inside `pages/components/Button.js` accidentally turns `/components/Button` into a public URL route. Always place UI components in a top-level `components/` directory.

## Exercises

### Exercise: Level 1

1. Given `pages/events/new.js`, `pages/events/[id].js`, and `pages/events/[...slug].js`, which file handles `/events/new`, `/events/e42`, and `/events/2026/05`?
2. Why should you use `router.replace('/dashboard')` instead of `router.push('/dashboard')` immediately after a successful login?
3. Open the **Exercises** tab and solve the **Catch-All Slug Parser** auto-graded challenge.
