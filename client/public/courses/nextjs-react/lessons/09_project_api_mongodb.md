# Module 09: Project Practice — MongoDB & Robust API Error Handling

## Separating DB Helpers & Validating Inputs

In fullstack Next.js API routes (`/api/newsletter` and `/api/comments/[eventId]`), always:
1. **Validate inputs on the server** even if the frontend form already validates (never trust client requests).
2. **Isolate database connection & query helpers** (`helpers/db-util.js`) so routes stay clean and testable.
3. **Wrap DB connection & insert/query calls in `try / catch`** returning `500` JSON errors cleanly and closing connections safely.

```js
function validateCommentInput({ email, name, text } = {}) {
  const cleanEmail = String(email || '').trim();
  const cleanName = String(name || '').trim();
  const cleanText = String(text || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@') || !cleanName || !cleanText) {
    return { ok: false, status: 422, error: 'Invalid input.' };
  }
  return {
    ok: true,
    status: 201,
    comment: { email: cleanEmail, name: cleanName, text: cleanText },
  };
}

console.log(validateCommentInput({ email: 'a@b.com', name: 'An', text: 'Great talk!' }));
console.log(validateCommentInput({ email: 'invalid', name: 'An', text: '' }));
```

## Exercises

### Exercise: Level 1

1. Write `validateCommentInput({ email, name, text })` returning HTTP 422 on invalid fields or 201 with trimmed values.
2. Filter MongoDB comments by `{ eventId }` and sort descending by `{ _id: -1 }` so newest comments render first.
3. Explain why returning separate HTTP statuses (`422` vs `500`) improves frontend error messaging.
