# Module 10: App-Wide State with React Context

## Global Notification Banner Pattern

Prop-drilling toast notifications from deeply nested forms up to `<Layout>` quickly becomes messy. **React Context** provides a lightweight global notification store:

- `NotificationContext` exposes `{ notification, showNotification, hideNotification }`.
- Wrap `<Component />` inside `<NotificationContextProvider>` in `pages/_app.js`.
- Auto-dismiss `success` and `error` banners after 3 seconds inside `useEffect` (returning `() => clearTimeout(timer)` to avoid memory leaks!).

```js
function notificationReducer(state, action) {
  switch (action.type) {
    case 'SHOW':
      return {
        title: action.payload.title,
        message: action.payload.message,
        status: action.payload.status, // 'pending' | 'success' | 'error'
      };
    case 'HIDE':
      return null;
    default:
      return state;
  }
}

let notif = notificationReducer(null, {
  type: 'SHOW',
  payload: { title: 'Saved', message: 'Subscribed!', status: 'success' },
});
console.log('Active:', notif);
notif = notificationReducer(notif, { type: 'HIDE' });
console.log('After hide:', notif);
```

## Exercises

### Exercise: Level 1

1. Implement `notificationReducer(state, action)` supporting `SHOW` and `HIDE` actions cleanly.
2. Explain why `pending` notifications should NOT auto-dismiss after 3 seconds while `success`/`error` should.
3. Describe why returning a cleanup function from `useEffect` matters when multiple notifications fire rapidly.
