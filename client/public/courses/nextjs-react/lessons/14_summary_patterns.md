# Module 14: Next.js & React Architecture Summary

## End-to-End Fullstack Flow Recap (Meetups App Blueprint)

Combining every concept from Modules 01–13 into one clean fullstack pattern:

1. **Routing:** `/` (Meetups list), `/new-meetup` (Creation form), `/[meetupId]` (Meetup detail).
2. **Data Fetching:** `getStaticProps` + `revalidate` reads MongoDB directly on the server; `getStaticPaths` generates detail routes with `fallback: 'blocking'`.
3. **Mutations:** `/api/new-meetup` validates `POST` JSON, inserts into MongoDB, and returns `201 Created`; frontend navigates programmatically via `router.replace('/')`.
4. **Polish & Security:** Add `next/head` metadata, `_app.js` layout, `next/image`, Context notifications, and NextAuth guards.

## Selecting the Right Rendering Mode

```js
function recommendPageMode({ requiresAuth, livePerRequest, dynamicParams }) {
  if (requiresAuth || livePerRequest) return 'SSR (getServerSideProps)';
  if (dynamicParams) return 'SSG + ISR (getStaticProps + getStaticPaths)';
  return 'SSG + ISR (getStaticProps)';
}

console.log(recommendPageMode({ requiresAuth: true, livePerRequest: false, dynamicParams: false }));
console.log(recommendPageMode({ requiresAuth: false, livePerRequest: false, dynamicParams: true }));
```

## Exercises

### Exercise: Level 1

1. Implement `recommendPageMode({ requiresAuth, livePerRequest, dynamicParams })` returning the optimal Next.js data-fetching pattern.
2. Trace the full request lifecycle of adding a new Meetup from form submit to MongoDB insert and ISR page refresh.
3. Audit a Next.js project checklist: SEO tags, image optimization, secret env isolation, and API auth guards.
