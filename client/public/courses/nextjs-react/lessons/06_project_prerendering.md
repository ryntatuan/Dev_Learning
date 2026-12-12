# Module 06: Project Practice — Pre-Rendering Strategy per Route

## Choosing the Best Strategy per Page

Real production apps mix rendering strategies cleanly across routes:

- **Home Page (`/`):** `getStaticProps` + `revalidate: 1800` (fast cached featured events).
- **Event Detail (`/events/[eventId]`):** `getStaticProps` + `getStaticPaths` pre-building only **featured** events with `fallback: 'blocking'` so builds stay fast even with 10,000 events!
- **Filtered Events (`/events/[...slug]`):** `getServerSideProps` (or client-side `useSWR`) since year/month combinations are dynamic.

## Optimizing Payload Transformation

```js
function normalizeEventsObject(rawMap) {
  return Object.entries(rawMap || {})
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

const normalized = normalizeEventsObject({
  e2: { title: 'Next Conf', date: '2026-10-01', isFeatured: true },
  e1: { title: 'JS Day', date: '2026-04-15', isFeatured: false },
});
console.log(normalized);
```

## Exercises

### Exercise: Level 1

1. Write `normalizeEventsObject(rawMap)` converting a Firebase-style `{ id: event }` object into an array sorted ascending by `date`.
2. Explain why pre-generating only featured event paths with `fallback: 'blocking'` improves build time.
3. Return `{ notFound: true }` from `getStaticProps` whenever an `eventId` does not exist.
