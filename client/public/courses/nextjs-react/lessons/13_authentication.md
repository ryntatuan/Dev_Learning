# Authentication with NextAuth.js, Sessions & Route Guards

Authentication in a full-stack Next.js app spans **three layers**: browser UI login state, server-side page protection (`getServerSideProps`), and API route authorization (`pages/api/*`). Securing only the UI leaves your API wide open—every layer must verify the signed session!

![NextAuth.js Credentials, JWT Cookie & Route Guards](images/nr-nextauth-flow.svg)

## 1. Password Hashing with `bcryptjs` (Never Store Plain Text!)

Before saving a user on signup (`POST /api/auth/signup`), always validate password strength and hash with a per-user cryptographic salt (`cost = 12`):

```javascript
// lib/auth.js
import { hash, compare } from 'bcryptjs';

export async function hashPassword(plainPassword) {
  return hash(plainPassword, 12);
}

export async function verifyPassword(plainPassword, hashedPassword) {
  return compare(plainPassword, hashedPassword);
}
```

> **Security Baseline:** Never return the `password` hash in API responses or JWT payloads, and return a generic error (`"Invalid email or password"`) on login failure so attackers cannot enumerate registered emails.

## 2. Configuring `pages/api/auth/[...nextauth].js`

NextAuth.js manages CSRF tokens, signed **HTTP-only JWT cookies** (inaccessible to XSS `document.cookie` scripts!), and session rotation automatically:

```javascript
// pages/api/auth/[...nextauth].js
import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { verifyPassword } from '../../../lib/auth';
import { connectDatabase } from '../../../helpers/db-util';

export const authOptions = {
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      async authorize(credentials) {
        const client = await connectDatabase();
        const user = await client.db().collection('users').findOne({
          email: credentials.email.trim().toLowerCase(),
        });

        if (!user) throw new Error('Invalid credentials.');

        const isValid = await verifyPassword(credentials.password, user.password);
        if (!isValid) throw new Error('Invalid credentials.');

        // Returned object is encoded into the signed JWT token
        return { id: user._id.toString(), email: user.email };
      },
    }),
  ],
};

export default NextAuth(authOptions);
```

## 3. Protecting Pages (SSR Guard) vs. Protecting API Routes

### Layer 1: Client UI Session (`SessionProvider` + `useSession`)
Wrap `_app.js` in `<SessionProvider session={pageProps.session}>` so navigation bars immediately reflect `status === 'authenticated'` and call `signIn('credentials', { redirect: false, email, password })` or `signOut()`.

### Layer 2: Server-Side Page Guard (Zero Flash of Protected UI!)
Instead of flashing `/profile` for 300 ms before redirecting in `useEffect`, verify the session inside `getServerSideProps` **before sending any HTML**:

```jsx
// pages/profile.js
import { getServerSession } from 'next-auth/next';
import { authOptions } from './api/auth/[...nextauth]';

export async function getServerSideProps(context) {
  const session = await getServerSession(context.req, context.res, authOptions);

  if (!session) {
    return {
      redirect: { destination: '/auth', permanent: false },
    };
  }

  return { props: { session } };
}
```

### Layer 3: API Route Guard (Mandatory!)
Every mutating endpoint (like `PATCH /api/user/change-password`) **must** verify the session on the server and derive `userEmail` strictly from `session.user.email`—never trust a `userId` sent in `req.body`!

```javascript
// pages/api/user/change-password.js
const session = await getServerSession(req, res, authOptions);
if (!session) {
  return res.status(401).json({ message: 'Not authenticated.' });
}
const authenticatedEmail = session.user.email;
```

### Try It: Route & API Access Control Guard
Click **▶ Try it** to test role & session route-guard decisions in the Playground:

```javascript
function evaluateRouteGuard({ session, requiresAuth, requiredRole }) {
  if (!requiresAuth) return { allow: true, status: 200 };
  if (!session) return { allow: false, status: 401, redirect: '/auth' };
  if (requiredRole && session.role !== requiredRole) {
    return { allow: false, status: 403, error: 'Forbidden' };
  }
  return { allow: true, status: 200 };
}

console.log('Guest -> /profile:', evaluateRouteGuard({ session: null, requiresAuth: true }));
console.log('User -> /admin:', evaluateRouteGuard({ session: { role: 'user' }, requiresAuth: true, requiredRole: 'admin' }));
console.log('Admin -> /admin:', evaluateRouteGuard({ session: { role: 'admin' }, requiresAuth: true, requiredRole: 'admin' }));
```

## Exercises

### Exercise: Level 1

1. Why is protecting `/profile` inside `getServerSideProps` strictly superior to checking `useSession()` inside `useEffect` on the client?
2. Why must `PATCH /api/user/change-password` read the target user's email from `session.user.email` instead of trusting `req.body.email`?
3. Open the **Exercises** tab and complete the Lesson 13 auto-graded challenge.
