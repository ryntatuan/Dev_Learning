# Module 08: Adding Backend Code with API Routes

## Serverless Backend Endpoints in `pages/api/`

Any file inside `pages/api/` exports a `handler(req, res)` function that executes **exclusively on the server**—never shipped in client bundles! You can safely access databases, secrets, and filesystem storage here:

```js
function routeApiHandler(method, body) {
  if (method === 'GET') {
    return { status: 200, json: { ok: true, items: [] } };
  }
  if (method === 'POST') {
    const email = String(body?.email || '').trim();
    if (!email.includes('@')) {
      return { status: 422, json: { message: 'Invalid email address.' } };
    }
    return { status: 201, json: { message: 'Saved!', email } };
  }
  return { status: 405, json: { message: 'Method Not Allowed' } };
}

console.log(routeApiHandler('POST', { email: 'dev@example.com' }));
console.log(routeApiHandler('DELETE', {}));
```

## Dynamic API Routes & Avoiding Self-Fetch in `getStaticProps`

- Dynamic API endpoints use the same bracket convention: `pages/api/feedback/[feedbackId].js`, accessed via `req.query.feedbackId`.
- **Important rule:** Inside `getStaticProps` / `getServerSideProps`, **do NOT `fetch()` your own internal `/api/...` route**—import and call the shared server helper function directly!

## Exercises

### Exercise: Level 1

1. Implement `routeApiHandler(method, body)` handling `GET` (200), `POST` (201 or 422 validation error), and unsupported methods (405).
2. Explain why calling `fetch('/api/items')` inside `getStaticProps` is an anti-pattern.
3. Describe why SPAs should never embed database credentials directly in browser code.
