# Module 03: Pages & File-Based Routing

## Static, Nested & Dynamic Routes

Every file inside `pages/` maps automatically to a URL path:

| File Path | Matched URL |
| :--- | :--- |
| `pages/index.js` | `/` |
| `pages/about.js` | `/about` |
| `pages/portfolio/[projectid].js` | `/portfolio/abc` |
| `pages/clients/[id]/[clientprojectid].js` | `/clients/max/p1` |
| `pages/blog/[...slug].js` | `/blog/2026/12/intro` (Catch-all) |
| `pages/404.js` | Custom 404 Not Found Page |

## Reading Route Params & Programmatic Navigation

Use `useRouter()` from `next/router` to read `router.query` and navigate imperatively with `router.push()`, while using `<Link href="...">` for client-side prefetched transitions:

```js
function parseCatchAllSegments(pathname, prefix = '/blog/') {
  if (!pathname.startsWith(prefix)) return [];
  return pathname
    .slice(prefix.length)
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);
}

console.log(parseCatchAllSegments('/blog/2026/12/nextjs-routing'));
// ['2026', '12', 'nextjs-routing']
```

## Exercises

### Exercise: Level 1

1. Map `/clients/max/project-a` to its exact nested file path in Next.js `pages/`.
2. Write `parseCatchAllSegments(pathname, prefix)` returning an array of non-empty path segments.
3. Explain why `<Link>` is preferred over plain `<a>` tags for internal Next.js navigation.
