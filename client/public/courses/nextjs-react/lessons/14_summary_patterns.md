# Next.js & React Architecture Summary & Production Patterns

You have progressed from core React state and file-system routing all the way to hybrid pre-rendering, serverless MongoDB APIs, Markdown static pipelines, and full-stack NextAuth.js security. This capstone reference distills the entire curriculum into a production decision playbook.

## 1. End-to-End Architecture Decision Matrix

| Engineering Question | Recommended Default | When to Switch |
|---|---|---|
| **How should this public page render?** | **SSG + ISR** (`getStaticProps` + `revalidate`) | Switch to **SSR** (`getServerSideProps`) only if output depends on per-request cookies/headers or real-time personalization |
| **How do I handle 50,000 dynamic detail pages?** | `getStaticPaths` with top hot IDs + **`fallback: 'blocking'`** | Use `fallback: false` only for small fixed route sets (`< 50` pages) |
| **Where do client mutations & secrets live?** | **`pages/api/*`** reading unprefixed `process.env.*` | Extract shared DB helpers into `lib/` so `getStaticProps` imports them directly (no self-HTTP fetch!) |
| **How should I manage shared state?** | **React Context** for low-frequency UI (auth, theme, toasts); **SWR** for server cache | Use **Zustand / Redux** if high-frequency global state causes subtree re-render bottlenecks |
| **How should I protect private pages & APIs?** | **HTTP-only JWT cookie** checked in `getServerSideProps` **AND** inside every private API route | Add Next.js Edge Middleware for fast path-prefix gating across dozens of private routes |

## 2. The Complete Full-Stack Meetups Pattern

A clean production Next.js feature (e.g., a Meetups platform) layers cleanly across four files:

1. **Page View + ISR (`pages/index.js`):** Queries MongoDB directly inside `getStaticProps`, maps `_id.toString()` to serializable JSON (Next.js rejects non-JSON `ObjectId`/`Date` instances!), and sets `revalidate: 10`.
2. **Dynamic Detail (`pages/[meetupId]/index.js`):** Exports `getStaticPaths` returning current IDs + `fallback: 'blocking'`, and `getStaticProps` querying one document by `new ObjectId(meetupId)` with `{ notFound: true }` on miss.
3. **Creation Form (`pages/new-meetup/index.js`):** Submits JSON via `fetch('/api/new-meetup', { method: 'POST', ... })` and navigates home with `router.push('/')` after success.
4. **Serverless API (`pages/api/new-meetup.js`):** Verifies `req.method === 'POST'`, validates required fields, inserts into MongoDB using a cached server-only client, and returns `201 Created`.

## 3. Top 7 Production Pitfalls to Avoid

| Pitfall | Symptom | Production Fix |
|---|---|---|
| **Serializing `ObjectId` or `Date` in `getStaticProps`** | `Error: Reason: object ("[object Object]") cannot be serialized as JSON` | Convert `_id: doc._id.toString()` and `createdAt: doc.createdAt.toISOString()` before returning `props` |
| **Self-fetching `/api/*` inside `getStaticProps`** | Build fails with `ECONNREFUSED` during `next build` | Call shared DB/file utility functions from `lib/` directly |
| **Missing `NEXT_PUBLIC_` discipline** | Secret DB keys leaked into client bundle | Never prefix secrets with `NEXT_PUBLIC_`; audit `.env` before deploy |
| **Unprotected API routes behind a guarded UI** | Attackers call `POST /api/...` directly via `curl` | Call `getServerSession(req, res, authOptions)` at the top of every private API handler |
| **Putting helper files inside `pages/`** | Utility modules accidentally exposed as broken URLs | Keep only route pages and `pages/api/*` inside `pages/`; store UI/helpers in `components/` and `lib/` |
| **Hydration Mismatch (`window` / `Date.now()` in render)** | React hydration warning & UI flicker | Read `window`, `localStorage`, or locale-sensitive dates inside `useEffect` |
| **Unoptimized huge images & giant Prism bundles** | Poor LCP score & slow mobile loads | Use `next/image` (with `priority` on hero) and `PrismLight` selective language imports |

### Try It: MongoDB Document Serializer for `getStaticProps`
Run this serializer check in the Playground to see how raw database records are safely transformed into JSON-serializable Next.js props:

```javascript
function serializeForNextProps(docs) {
  return docs.map((doc) => ({
    id: String(doc._id),
    title: doc.title,
    date: doc.createdAt instanceof Date ? doc.createdAt.toISOString() : String(doc.createdAt),
    tags: Array.isArray(doc.tags) ? doc.tags : [],
  }));
}

const rawDbRows = [
  { _id: { toString: () => '65f1a2b3' }, title: 'Next.js Meetup', createdAt: new Date('2026-05-01T10:00:00Z'), tags: ['react', 'ssr'] },
];

console.log(JSON.stringify(serializeForNextProps(rawDbRows), null, 2));
```

## Exercises

### Exercise: Level 1

1. Why does returning a raw MongoDB document containing `_id: new ObjectId(...)` or `createdAt: new Date()` directly from `getStaticProps` throw a Next.js serialization error?
2. Walk through all four files required to build an end-to-end "Create & View Meetup" flow in Next.js without exposing database credentials to the browser.
3. Open the **Exercises** tab and complete the final Lesson 14 auto-graded challenge!
