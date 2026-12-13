# Page Pre-Rendering: SSG, ISR, SSR & Client Fetching (SWR)

Pre-rendering is Next.js's superpower. By default, Next.js pre-renders every page that has no dynamic server data. When a page *does* need external data, you choose between **Static Generation (`getStaticProps`)**, **Incremental Static Regeneration (`revalidate`)**, **Server-Side Rendering (`getServerSideProps`)**, or **Client-Side Fetching (`useSWR`)**.

![Incremental Static Regeneration (ISR) Lifecycle](images/nr-isr-lifecycle.svg)

## 1. Static Generation (`getStaticProps`) & ISR

`getStaticProps` runs **strictly on the server at build time** (never bundled into client JavaScript!), meaning you can safely use Node.js `fs`, read local files, or query a database directly:

```jsx
// pages/products/index.js
import fs from 'node:fs/promises';
import path from 'node:path';

export async function getStaticProps() {
  const filePath = path.join(process.cwd(), 'data', 'products.json');
  const raw = await fs.readFile(filePath, 'utf8');
  const products = JSON.parse(raw);

  if (!products.length) {
    return { notFound: true }; // Renders pages/404.js automatically
  }

  return {
    props: { products },
    revalidate: 60, // ISR: regenerate static HTML in background at most once per 60s
  };
}

export default function ProductsPage({ products }) {
  return (
    <ul>
      {products.map((p) => <li key={p.id}>{p.title}</li>)}
    </ul>
  );
}
```

### How Incremental Static Regeneration (ISR) Works
1. Build generates static HTML and caches it on the CDN edge.
2. Visitors within the `60s` window receive cached static HTML in `< 50 ms`.
3. First visitor *after* `60s` still receives the cached page immediately (zero wait!), while Next.js triggers a background regeneration and swaps the fresh HTML into the cache for all subsequent visitors (**stale-while-revalidate**).

## 2. Dynamic Static Routes (`getStaticPaths`)

Because Next.js cannot guess every possible `[pid]` at build time, any dynamic route using `getStaticProps` **must** also export `getStaticPaths`:

```jsx
// pages/products/[pid].js
export async function getStaticPaths() {
  return {
    paths: [
      { params: { pid: 'p1' } },
      { params: { pid: 'p2' } },
    ],
    fallback: 'blocking', // false | true | 'blocking'
  };
}
```

| `fallback` Mode | Behavior for Unlisted `pid` | Best Used When |
|---|---|---|
| `false` | Immediately returns **404 Not Found** | Small, finite set of pages (e.g., 15 docs pages) |
| `true` | Serves an instant fallback shell (`router.isFallback === true`), then renders & caches on demand | Huge catalogs where showing a skeleton immediately beats waiting |
| `'blocking'` | Server generates HTML on first visit (like SSR), then caches it statically for all future visits | Best SEO + zero loading flicker for 100K-item e-commerce catalogs |

### Try It: Generating `getStaticPaths` Payloads
Run this helper in the Playground to verify the exact `{ paths, fallback }` contract Next.js requires (remember: param values **must** be strings!):

```javascript
function buildStaticPaths(ids, paramName = 'id') {
  return {
    paths: ids.map((id) => ({ params: { [paramName]: String(id) } })),
    fallback: 'blocking',
  };
}

console.log(JSON.stringify(buildStaticPaths([101, 102, 103], 'pid'), null, 2));
```

## 3. Server-Side Rendering (`getServerSideProps`)

Use `getServerSideProps` when you need incoming **request cookies/headers**, strict per-request auth checks, or guaranteed real-time data on every load:

```jsx
// pages/profile.js
export async function getServerSideProps(context) {
  const { req, res, params } = context;
  const sessionToken = req.cookies.session;

  if (!sessionToken) {
    return {
      redirect: { destination: '/auth', permanent: false },
    };
  }

  return {
    props: { username: 'ada_lovelace', reqHost: req.headers.host },
  };
}
```

> **Performance Warning:** `getServerSideProps` cannot be cached on a CDN by default and blocks Time-To-First-Byte (TTFB) until your database finishes. Prefer **SSG + ISR** unless you genuinely need per-request cookies or real-time personalization!

## 4. Client-Side Fetching with `useSWR` (Hybrid Pre-Render)

For rapidly changing dashboards (e.g., live sales totals or comment counts), pre-render the initial snapshot with `getStaticProps` and pass it as `fallbackData` to **SWR** so the page paints instantly AND revalidates automatically in the browser:

```jsx
import useSWR from 'swr';

const fetcher = (url) => fetch(url).then((r) => r.json());

export default function SalesDashboard({ initialSales }) {
  const { data, error } = useSWR('/api/sales', fetcher, {
    fallbackData: initialSales,
    refreshInterval: 10000,
  });

  if (error) return <p>Failed to load live sales.</p>;
  return <pre>{JSON.stringify(data, null, 2)}</pre>;
}
```

## Exercises

### Exercise: Level 1

1. Compare `fallback: false`, `fallback: true`, and `fallback: 'blocking'` inside `getStaticPaths`.
2. Explain why `getStaticProps` can safely import Node's `fs` module and read `process.env.DB_PASSWORD` without leaking them to browser users.
3. Open the **Exercises** tab and implement `buildStaticPaths(ids, paramName)`.
