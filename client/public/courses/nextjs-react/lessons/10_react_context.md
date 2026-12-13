# App-Wide State Management with React Context

When a user subscribes to a newsletter or posts a comment in a deeply nested form, you want a clean global **Toast Notification Banner** (`Pending → Success / Error`) at the bottom of the screen—without passing `showNotification` through 6 layers of props. **React Context** solves cross-cutting UI state cleanly with zero extra dependencies.

## 1. Designing the `NotificationContext` Store

Place shared Context stores in a dedicated `store/` directory and expose a clean, typed interface with `pending`, `success`, and `error` states:

```jsx
// store/notification-context.js
import { createContext, useEffect, useState } from 'react';

const NotificationContext = createContext({
  notification: null, // { title, message, status: 'pending' | 'success' | 'error' }
  showNotification: () => {},
  hideNotification: () => {},
});

export function NotificationContextProvider({ children }) {
  const [activeNotification, setActiveNotification] = useState(null);

  // Auto-dismiss success & error toasts after 3 seconds (keep 'pending' visible until done)
  useEffect(() => {
    if (activeNotification && (activeNotification.status === 'success' || activeNotification.status === 'error')) {
      const timer = setTimeout(() => setActiveNotification(null), 3000);
      return () => clearTimeout(timer); // Clean up timer if a newer toast arrives!
    }
  }, [activeNotification]);

  function showNotificationHandler(data) {
    setActiveNotification(data);
  }

  function hideNotificationHandler() {
    setActiveNotification(null);
  }

  const contextValue = {
    notification: activeNotification,
    showNotification: showNotificationHandler,
    hideNotification: hideNotificationHandler,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
}

export default NotificationContext;
```

## 2. Wiring the Provider in `_app.js` & Rendering in `<Layout>`

Wrap the entire app in `pages/_app.js` so **every page and layout component** shares the same notification banner instance across route navigations:

```jsx
// pages/_app.js
import Layout from '../components/layout/Layout';
import { NotificationContextProvider } from '../store/notification-context';

export default function MyApp({ Component, pageProps }) {
  return (
    <NotificationContextProvider>
      <Layout>
        <Component {...pageProps} />
      </Layout>
    </NotificationContextProvider>
  );
}
```

Inside `components/layout/Layout.jsx`, subscribe via `useContext(NotificationContext)` and mount `<Notification />` only when `activeNotification` is non-null.

## 3. Triggering Optimistic / Pending Lifecycle from Any Component

```jsx
const notificationCtx = useContext(NotificationContext);

async function submitNewsletter(email) {
  notificationCtx.showNotification({
    title: 'Signing up...',
    message: 'Registering your email for updates.',
    status: 'pending',
  });

  try {
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Subscription failed');

    notificationCtx.showNotification({
      title: 'Success!',
      message: 'You are subscribed to the newsletter.',
      status: 'success',
    });
  } catch (err) {
    notificationCtx.showNotification({
      title: 'Error',
      message: err.message,
      status: 'error',
    });
  }
}
```

## 4. When to Use React Context vs. External State Libraries

| Use Case | Best Tool | Why |
|---|---|---|
| Low-frequency global UI state (theme, toast banners, current auth user, locale) | **React Context** | Zero bundle overhead, native to React |
| Server-cached API data (caching, deduplication, background refetch) | **SWR / TanStack Query** | Handles stale-while-revalidate, retries, and focus refetching automatically |
| High-frequency fine-grained client state (canvas editor, multi-pane workspace) | **Zustand / Redux Toolkit** | Selector subscriptions prevent re-rendering unrelated subtrees |

### Try It: Notification State Reducer Logic
Test auto-dismiss eligibility and notification state transitions right in the Playground:

```javascript
function nextNotificationState(current, action) {
  if (action.type === 'SHOW') return { ...action.payload, autoDismiss: action.payload.status !== 'pending' };
  if (action.type === 'HIDE') return null;
  return current;
}

const s1 = nextNotificationState(null, { type: 'SHOW', payload: { title: 'Saving...', status: 'pending' } });
const s2 = nextNotificationState(s1, { type: 'SHOW', payload: { title: 'Saved!', status: 'success' } });
const s3 = nextNotificationState(s2, { type: 'HIDE' });
console.log({ s1, s2, s3 });
```

## Exercises

### Exercise: Level 1

1. Why must the `useEffect` auto-dismiss timer inside `NotificationContextProvider` return `() => clearTimeout(timer)`?
2. Why does `NotificationContext` deliberately **not** auto-dismiss notifications with `status === 'pending'`?
3. Open the **Exercises** tab and complete the Lesson 10 auto-graded challenge.
