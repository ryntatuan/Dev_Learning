# Module 13: Adding Authentication & Route Protection

## How Authentication Works in Fullstack Next.js

1. **Signup (`/api/auth/signup`):** Validate email/password length, verify email uniqueness in DB, and **hash passwords** using `bcryptjs` before saving (never store plaintext!).
2. **Login (`next-auth` Credentials Provider):** Verify credentials server-side inside `authorize()` and issue an **HTTP-only encrypted JWT session cookie**.
3. **Session Provider:** Wrap `_app.js` in `<SessionProvider session={pageProps.session}>` to read session status with `useSession()`.

## Protecting Pages & API Routes

- **Server-Side Page Guard (preferred over flickering client guards):** Check `getSession({ req })` inside `getServerSideProps`; if unauthenticated, return `{ redirect: { destination: '/auth', permanent: false } }`.
- **API Route Guard (`/api/user/change-password`):** Always verify the active session at the very top of protected API handlers and return `401 Unauthorized` if missing!

```js
function guardProtectedRoute(session, loginPath = '/auth') {
  if (!session || !session.user?.email) {
    return { redirect: { destination: loginPath, permanent: false } };
  }
  return { props: { userEmail: session.user.email } };
}

console.log(guardProtectedRoute(null));
console.log(guardProtectedRoute({ user: { email: 'dev@example.com' } }));
```

## Exercises

### Exercise: Level 1

1. Write `guardProtectedRoute(session, loginPath)` returning a Next.js `redirect` object when unauthenticated or `props` when signed in.
2. Explain why server-side guards inside `getServerSideProps` prevent UI flash compared to client-side `useEffect` redirects.
3. Explain why protected API routes MUST check session server-side even when the frontend hides the button.
