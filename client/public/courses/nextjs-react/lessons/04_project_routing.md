# Module 04: Project Practice — Events App & Routing Architecture

## Planning Pages & Shared Layout Wrapper

An Events application cleanly separates four route entry points wrapped by one shared `<Layout>` inside `pages/_app.js`:

- `/` — Featured Events homepage
- `/events` — All Events with Year/Month filter form
- `/events/[eventId]` — Single Event Detail page
- `/events/[...slug]` — Filtered Events by `/events/<year>/<month>`

## Validating Filter Slugs Safely

Because catch-all `slug` params arrive as strings from the URL, always parse and validate numeric bounds before filtering events:

```js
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
  { id: 'e1', title: 'React Conf', date: '2026-05-12' },
  { id: 'e2', title: 'Next Summit', date: '2026-06-20' },
];
console.log(filterEventsByYearMonth(sample, '2026', '5'));
```

## Exercises

### Exercise: Level 1

1. Implement `filterEventsByYearMonth(events, yearStr, monthStr)` returning `{ valid, items }` with strict month `1..12` checks.
2. Connect a filter form's submit handler to `router.push(\`/events/${year}/${month}\`)`.
3. Explain why putting `<MainHeader>` inside `<Layout>` in `_app.js` avoids repeating navigation across every page.
