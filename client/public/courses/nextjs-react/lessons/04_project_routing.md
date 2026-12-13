# Project Practice: Events App Routing, Layouts & Filters

Theory clicks when you wire real routes together. In this hands-on project module, you design the complete routing architecture, shared application shell, and URL-driven filter workflow for a multi-page **Events Directory** application.

## 1. Designing the Route Map & Data Contract

Before writing components, map every user journey to an exact file in `pages/`:

| Route URL | File in `pages/` | Purpose |
|---|---|---|
| `/` | `pages/index.js` | Featured Events landing page |
| `/events` | `pages/events/index.js` | Full event catalog + Year/Month filter form |
| `/events/[eventId]` | `pages/events/[eventId].js` | Single event detail page (banner, date, address, description) |
| `/events/[...slug]` | `pages/events/[...slug].js` | Filtered results page (`/events/2026/5`) |

> **Why Put Filters in the URL Instead of Local State?** Navigating to `/events/2026/5` makes filtered search views **bookmarkable, shareable, and browser-back-button friendly**, and allows Next.js to pre-render or SSR filtered pages directly!

## 2. Building a Persistent Shared Layout (`_app.js`)

Rather than importing `<MainHeader />` on every single page, wrap `<Component {...pageProps} />` once inside `pages/_app.js`:

```jsx
// components/layout/Layout.jsx
import MainHeader from './MainHeader';

export default function Layout({ children }) {
  return (
    <>
      <MainHeader />
      <main className="page-container">{children}</main>
    </>
  );
}

// pages/_app.js
import Layout from '../components/layout/Layout';
import '../styles/globals.css';

export default function MyApp({ Component, pageProps }) {
  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}
```

## 3. Filter Form → Programmatic Catch-All Navigation

Use `useRef` for lightweight form reads and `router.push()` to navigate cleanly to the catch-all filter route:

```jsx
// components/events/EventsSearch.jsx
import { useRef } from 'react';

export default function EventsSearch({ onSearch }) {
  const yearRef = useRef();
  const monthRef = useRef();

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(yearRef.current.value, monthRef.current.value);
  }

  return (
    <form onSubmit={handleSubmit} className="filter-bar">
      <select id="year" ref={yearRef} aria-label="Year">
        <option value="2025">2025</option>
        <option value="2026">2026</option>
      </select>
      <select id="month" ref={monthRef} aria-label="Month">
        <option value="5">May</option>
        <option value="6">June</option>
      </select>
      <button type="submit">Find Events</button>
    </form>
  );
}
```

And inside `pages/events/index.js`:

```jsx
const router = useRouter();
function findEventsHandler(year, month) {
  router.push(`/events/${year}/${month}`);
}
```

## 4. Validating Catch-All Segments Safely

Users can manually type `/events/abc/99` or `/events/2026/5/extra` into the address bar. Always guard your catch-all page before querying data!

```jsx
// pages/events/[...slug].js
import { useRouter } from 'next/router';

export default function FilteredEventsPage() {
  const { query } = useRouter();
  const slug = query.slug;

  if (!slug) return <p>Loading...</p>;

  const [yearStr, monthStr] = slug;
  const year = Number(yearStr);
  const month = Number(monthStr);

  const isInvalid =
    slug.length !== 2 ||
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    year < 2020 ||
    year > 2035 ||
    month < 1 ||
    month > 12;

  if (isInvalid) {
    return <p role="alert">Invalid filter URL. Choose a valid year and month (1–12).</p>;
  }

  return <p>Showing events for {year}-{String(month).padStart(2, '0')}</p>;
}
```

### Try It: Year/Month Slug Validator & Filter
Test valid and malformed filter URLs directly in the Playground:

```javascript
function filterEventsByYearMonth(events, yearStr, monthStr) {
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    return { valid: false, items: [] };
  }
  const items = events.filter((ev) => {
    const [y, m] = ev.date.split('-').map(Number);
    return y === year && m === month;
  });
  return { valid: true, items };
}

const sample = [
  { id: 'e1', title: 'React Summit', date: '2026-05-12' },
  { id: 'e2', title: 'Next.js Conf', date: '2026-06-20' },
];

console.log('Valid May 2026:', filterEventsByYearMonth(sample, '2026', '5'));
console.log('Invalid Month 13:', filterEventsByYearMonth(sample, '2026', '13'));
```

## Exercises

### Exercise: Level 1

1. Why does placing `<Layout>` inside `pages/_app.js` preserve navigation bar state across route changes?
2. What edge cases must `pages/events/[...slug].js` check before filtering events (`slug === undefined`, `slug.length !== 2`, `NaN`, out-of-range months)?
3. Open the **Exercises** tab and complete the **Events Year/Month Slug Filter** auto-graded challenge.
