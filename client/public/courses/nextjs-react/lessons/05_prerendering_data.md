# Module 05: Page Pre-Rendering & Data Fetching

## Static Generation (`getStaticProps`) & ISR

`getStaticProps(context)` runs **only on the server** at build time (never bundled to the browser!), so you can read the filesystem (`fs`) or query databases directly. Adding `revalidate: 60` activates **Incremental Static Regeneration (ISR)**, regenerating stale pages in the background at most once every 60 seconds:

```js
function shouldRevalidate(lastBuiltMs, nowMs, revalidateSec) {
  return (nowMs - lastBuiltMs) / 1000 >= revalidateSec;
}

console.log(shouldRevalidate(1000, 62000, 60)); // true
console.log(shouldRevalidate(1000, 30000, 60)); // false
```

## Dynamic SSG with `getStaticPaths` & `fallback`

Dynamic pages (`[pid].js`) using `getStaticProps` must export `getStaticPaths()` telling Next.js which parameter values to pre-build, plus `fallback`:
- `fallback: false` -> unknown paths immediately return 404.
- `fallback: true` -> renders a fallback loading state while generating on demand.
- `fallback: 'blocking'` -> waits server-side until HTML finishes generating before responding.

## Server-Side Rendering (`getServerSideProps`) & Client Fetching (`useSWR`)

- Use `getServerSideProps(context)` when data **must run on every single incoming request** (accessing `req`, `res`, cookies, or live dashboards).
- Combine SSG initial props with **client-side `useSWR`** for real-time updates (e.g., stock prices or live sales) without losing initial SEO HTML.

## Exercises

### Exercise: Level 1

1. Write `buildStaticPaths(ids, paramName)` returning `{ paths: ids.map(id => ({ params: { [paramName]: String(id) } })), fallback: 'blocking' }`.
2. Compare `fallback: false`, `fallback: true`, and `fallback: 'blocking'`.
3. Identify when `getServerSideProps` is mandatory instead of `getStaticProps`.
