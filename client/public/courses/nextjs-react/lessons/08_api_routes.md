# Adding Backend Code with API Routes (Fullstack React)

Any file placed inside `pages/api/` is **never shipped to the browser**. Instead, Next.js deploys it as a Node.js serverless HTTP endpoint—letting you validate forms, talk to databases, sign JWTs, and send emails inside the exact same repository as your React UI.

![Serverless API Routes & MongoDB Persistence Flow](images/nr-api-mongodb.svg)

## 1. Anatomy of a Next.js API Route Handler

Every API route exports a default handler function `(req, res) => { ... }` modeled on Node's `http` / Express conventions:

```javascript
// pages/api/feedback.js
import fs from 'node:fs/promises';
import path from 'node:path';

export function buildFeedbackPath() {
  return path.join(process.cwd(), 'data', 'feedback.json');
}

export async function readFeedback(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

export default async function handler(req, res) {
  const filePath = buildFeedbackPath();

  if (req.method === 'POST') {
    const { email, text } = req.body || {};

    if (!email || !email.includes('@') || !text || text.trim().length < 5) {
      return res.status(422).json({ message: 'Valid email and feedback (>= 5 chars) required.' });
    }

    const newItem = { id: new Date().toISOString(), email: email.trim(), text: text.trim() };
    const existing = await readFeedback(filePath);
    existing.push(newItem);
    await fs.writeFile(filePath, JSON.stringify(existing, null, 2));

    return res.status(201).json({ message: 'Saved', feedback: newItem });
  }

  if (req.method === 'GET') {
    const items = await readFeedback(filePath);
    return res.status(200).json({ feedback: items });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ message: `Method ${req.method} Not Allowed` });
}
```

## 2. Dynamic API Routes (`pages/api/[id].js`)

API routes support the exact same bracket syntax as page routes:
- `pages/api/feedback/[feedbackId].js` → `GET /api/feedback/fb_42` reads `req.query.feedbackId`.
- `pages/api/auth/[...nextauth].js` → Catch-all endpoint handling `/api/auth/signin`, `/api/auth/callback`, `/api/auth/session`.

```javascript
// pages/api/feedback/[feedbackId].js
import { buildFeedbackPath, readFeedback } from '../feedback';

export default async function handler(req, res) {
  const { feedbackId } = req.query;
  const list = await readFeedback(buildFeedbackPath());
  const match = list.find((item) => item.id === feedbackId);

  if (!match) {
    return res.status(404).json({ message: 'Feedback not found' });
  }
  return res.status(200).json({ feedback: match });
}
```

## 3. Calling API Routes from React vs. Pre-Rendering

| Caller | Correct Pattern | Anti-Pattern to Avoid |
|---|---|---|
| **Browser React Component** | `fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })` | Putting DB credentials directly in client components |
| **`getStaticProps` / `getServerSideProps`** | **Import the shared helper function directly** (`readFeedback()`) | **NEVER `fetch('http://localhost:3000/api/...')` from `getStaticProps`** — your own API server isn't even running during `next build`! |

> **Critical Rule:** Share database/file query helpers (`lib/db.js`) between `pages/api/*` and `getStaticProps`/`getServerSideProps` instead of making self-HTTP calls during server rendering.

### Try It: REST Method & Payload Validator
Click **▶ Try it** to simulate an API route handler's HTTP status dispatch in the Playground:

```javascript
function validateFeedbackRequest(method, body) {
  if (method !== 'POST') return { status: 405, error: 'Method Not Allowed' };
  const email = String(body?.email || '').trim();
  const text = String(body?.text || '').trim();
  if (!email.includes('@') || text.length < 5) {
    return { status: 422, error: 'Invalid email or feedback text' };
  }
  return { status: 201, data: { email, text } };
}

console.log(validateFeedbackRequest('GET', {}));
console.log(validateFeedbackRequest('POST', { email: 'bad', text: 'hi' }));
console.log(validateFeedbackRequest('POST', { email: 'dev@app.io', text: 'Love the SSR guide!' }));
```

## Exercises

### Exercise: Level 1

1. Why must you **never** call `fetch('http://localhost:3000/api/...')` inside `getStaticProps`, and what is the proper alternative?
2. Which HTTP status codes should an API route return for: (a) unsupported HTTP method, (b) invalid form input, (c) newly created resource?
3. Open the **Exercises** tab and complete the Lesson 08 auto-graded challenge.
