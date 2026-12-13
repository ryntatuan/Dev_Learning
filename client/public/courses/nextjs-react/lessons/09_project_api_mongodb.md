# Project Practice: Newsletter & Comments API with MongoDB

Flat JSON files break immediately on serverless hosts (like Vercel) because the container filesystem is read-only and ephemeral. In production, Next.js API routes persist user data in a managed database such as **MongoDB Atlas** or **PostgreSQL**.

## 1. Designing the Full-Stack Endpoints

For our Events App, we add two database-backed API endpoints:

| Endpoint | Methods | Purpose | Collection |
|---|---|---|---|
| `/api/newsletter` | `POST` | Register a subscriber email (with server-side validation) | `newsletter` |
| `/api/comments/[eventId]` | `GET`, `POST` | Fetch sorted comments for one event; append a new comment | `comments` |

## 2. Reusable Database Helper & Connection Hygiene

Never duplicate MongoDB connection strings across ten API routes! Extract a dedicated `helpers/db-util.js` module reading `process.env.MONGODB_URI` (and caching the client promise across warm serverless invocations):

```javascript
// helpers/db-util.js
import { MongoClient } from 'mongodb';

let cachedClient = null;

export async function connectDatabase() {
  if (cachedClient) return cachedClient;
  const client = await MongoClient.connect(process.env.MONGODB_URI);
  cachedClient = client;
  return client;
}

export async function insertDocument(client, collection, document) {
  const db = client.db();
  return db.collection(collection).insertOne(document);
}

export async function getDocuments(client, collection, filter = {}, sort = { _id: -1 }) {
  const db = client.db();
  return db.collection(collection).find(filter).sort(sort).toArray();
}
```

## 3. Defensive Error Handling in `pages/api/comments/[eventId].js`

Production API routes distinguish between **client validation errors (`422`)** and **infrastructure/DB failures (`500`)** while keeping error responses safe (never leaking raw stack traces or DB URIs):

```javascript
// pages/api/comments/[eventId].js
import { connectDatabase, getDocuments, insertDocument } from '../../../helpers/db-util';

export default async function handler(req, res) {
  const { eventId } = req.query;

  let client;
  try {
    client = await connectDatabase();
  } catch {
    return res.status(500).json({ message: 'Database connection failed.' });
  }

  if (req.method === 'POST') {
    const { email, name, text } = req.body || {};

    if (!email?.includes('@') || !name?.trim() || !text?.trim()) {
      return res.status(422).json({ message: 'Please provide a valid email, name, and comment.' });
    }

    const newComment = {
      eventId,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };

    try {
      const result = await insertDocument(client, 'comments', newComment);
      return res.status(201).json({
        message: 'Comment added.',
        comment: { ...newComment, _id: result.insertedId },
      });
    } catch {
      return res.status(500).json({ message: 'Failed to store comment.' });
    }
  }

  if (req.method === 'GET') {
    try {
      const comments = await getDocuments(client, 'comments', { eventId }, { _id: -1 });
      return res.status(200).json({ comments });
    } catch {
      return res.status(500).json({ message: 'Failed to load comments.' });
    }
  }

  res.setHeader('Allow', ['GET', 'POST']);
  return res.status(405).json({ message: 'Method Not Allowed' });
}
```

> **Never Trust Client-Side Validation Alone:** Even if your React form uses HTML5 `required` and `type="email"`, anyone can send a raw `curl -X POST` with malformed fields. **Server-side validation inside the API route is mandatory.**

### Try It: Comment Payload Sanitizer & Validator
Click **▶ Try it** to test normalizing and validating comment submissions in the Playground:

```javascript
function validateCommentPayload({ eventId, email, name, text }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanName = String(name || '').trim();
  const cleanText = String(text || '').trim();
  if (!eventId || !cleanEmail.includes('@') || !cleanName || !cleanText) {
    return { ok: false, status: 422, message: 'Invalid comment fields' };
  }
  return {
    ok: true,
    status: 201,
    doc: { eventId, email: cleanEmail, name: cleanName, text: cleanText },
  };
}

console.log(validateCommentPayload({ eventId: 'e1', email: 'Ada@Dev.IO ', name: ' Ada ', text: 'Great talk!' }));
console.log(validateCommentPayload({ eventId: 'e1', email: 'invalid', name: '', text: '' }));
```

## Exercises

### Exercise: Level 1

1. Why does writing to local JSON files fail in production on Vercel serverless functions, and why should you cache the `MongoClient` connection across warm invocations?
2. Separate the `try/catch` blocks for connecting to MongoDB vs. executing `insertOne()`—how does that improve debugging and error messages?
3. Open the **Exercises** tab and complete the Lesson 09 auto-graded challenge.
