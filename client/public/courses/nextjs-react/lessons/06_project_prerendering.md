# Project Practice: Combining SSG, ISR, SSR & Client Data

Real applications rarely pick just *one* rendering mode across the entire site. In this project deep dive, we upgrade our **Events App** from hardcoded dummy arrays to a live remote database (Firebase Realtime DB / REST JSON), assigning the optimal Next.js strategy to each route.

## 1. Per-Route Rendering Matrix for the Events App

| Route | Chosen Strategy | Exact Reasoning |
|---|---|---|
| `/` (Featured Events) | **SSG + ISR (`revalidate: 1800`)** | Highest traffic entry page; featured events change rarely; must load in `< 50 ms` from CDN |
| `/events` (All Events) | **SSG + ISR (`revalidate: 60`)** | Public SEO catalog that updates moderately often |
| `/events/[eventId]` | **SSG + `getStaticPaths` (`fallback: 'blocking'`)** | Pre-build only **featured** event IDs at build time; generate & cache less popular event pages on first visit |
| `/events/[...slug]` | **SSR (`getServerSideProps`)** or **Client SWR** | Hundreds of `(year, month)` combinations—pre-rendering every possible date pair wastes build time! |

> **Build-Time Optimization Tip:** If you have 50,000 events, pre-building all 50,000 inside `getStaticPaths` makes deploys take 20 minutes! Instead, pre-build only the top ~50 **featured** events and set `fallback: 'blocking'` + `revalidate: 30` so every other event generates cleanly on demand and caches automatically.

## 2. Normalizing Remote API Responses

Many real backends (such as Firebase Realtime DB) return keyed maps `{ e1: { title, date }, e2: { title, date } }` instead of sorted arrays. Always encapsulate data fetching and normalization inside a shared `helpers/api-util.js` module so `getStaticProps`, `getStaticPaths`, and API routes stay DRY:

```javascript
// helpers/api-util.js
export function normalizeEventsObject(rawMap) {
  return Object.entries(rawMap || {})
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getAllEvents() {
  const res = await fetch(`${process.env.EVENTS_DB_URL}/events.json`);
  if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
  const data = await res.json();
  return normalizeEventsObject(data);
}

export async function getFeaturedEvents() {
  const all = await getAllEvents();
  return all.filter((ev) => ev.isFeatured);
}
```

### Try It: Normalize & Sort Keyed API Records
Click **▶ Try it** to run the exact normalization pipeline in the Playground:

```javascript
function normalizeEventsObject(rawMap) {
  return Object.entries(rawMap || {})
    .map(([id, data]) => ({ id, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

const firebasePayload = {
  e3: { title: 'GraphQL Galaxy', date: '2026-11-15', isFeatured: false },
  e1: { title: 'Next.js Conf', date: '2026-04-20', isFeatured: true },
  e2: { title: 'React Europe', date: '2026-07-08', isFeatured: true },
};

console.log(normalizeEventsObject(firebasePayload));
```

## 3. Implementing Smart `getStaticPaths` + `notFound`

```jsx
// pages/events/[eventId].js
import { getEventById, getFeaturedEvents } from '../../helpers/api-util';

export async function getStaticPaths() {
  const featured = await getFeaturedEvents();
  return {
    paths: featured.map((ev) => ({ params: { eventId: ev.id } })),
    fallback: 'blocking',
  };
}

export async function getStaticProps({ params }) {
  const event = await getEventById(params.eventId);

  if (!event) {
    return { notFound: true }; // Clean HTTP 404 for invalid IDs
  }

  return {
    props: { selectedEvent: event },
    revalidate: 30,
  };
}
```

## 4. Handling Filtered Routes with `getServerSideProps`

For `/events/2026/5`, validate params inside `getServerSideProps` and return either clean props or a `hasError: true` flag (or `notFound: true`) so invalid URLs never throw unhandled 500 crashes:

```jsx
export async function getServerSideProps({ params }) {
  const [yearStr, monthStr] = params.slug || [];
  const year = Number(yearStr);
  const month = Number(monthStr);

  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { props: { hasError: true, events: [] } };
  }

  const events = await getFilteredEvents({ year, month });
  return { props: { hasError: false, events, date: { year, month } } };
}
```

## Exercises

### Exercise: Level 1

1. Why should `pages/events/[eventId].js` pre-render only featured events in `getStaticPaths` with `fallback: 'blocking'` instead of returning all 100,000 events?
2. What HTTP status code does Next.js return when `getStaticProps` returns `{ notFound: true }`?
3. Open the **Exercises** tab and solve the **Normalize & Sort Events Object** auto-graded challenge.
