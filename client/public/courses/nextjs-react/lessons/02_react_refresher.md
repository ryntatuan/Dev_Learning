# React Refresher: Components, Props, State, Effects & Context

Next.js builds directly on React's declarative mental model. Mastering **component composition, immutable state updates, effect cleanup, and Context** ensures your Next.js pages stay bug-free during both server pre-rendering and browser hydration.

![React Unidirectional Data Flow & Context Provider](images/nr-react-state-flow.svg)

## 1. Component Composition & Unidirectional Props

In React, UI is a pure function of state and props (`UI = f(state, props)`). Data flows strictly **top-down** through props, while child components notify parents **bottom-up** by invoking callback props.

```jsx
// components/ui/Card.jsx — Wrapper component using props.children
export function Card({ children }) {
  return <article className="meetup-card">{children}</article>;
}

// components/meetups/MeetupItem.jsx — Presentational component
export function MeetupItem({ id, title, address, isFavorite, onToggleFavorite }) {
  return (
    <Card>
      <h3>{title}</h3>
      <address>{address}</address>
      <button type="button" onClick={() => onToggleFavorite(id)}>
        {isFavorite ? 'Remove Favorite' : 'Add to Favorites'}
      </button>
    </Card>
  );
}
```

> **Composition Rule:** Prefer `props.children` wrapper components (`<Card>`, `<Layout>`) over deeply nested configuration props—it keeps JSX readable and avoids tight coupling between layout shells and page content.

## 2. State Updates & Immutability (`useState`)

React decides whether to re-render by comparing the **object/array reference** (`Object.is(prev, next)`). Mutating an array in place with `.push()` or `.splice()` keeps the same reference, so React silently skips re-rendering!

| Pattern | Mutating (Bug!) | Immutable (Correct!) |
|---|---|---|
| **Add item** | `items.push(newItem); setItems(items)` | `setItems((prev) => [...prev, newItem])` |
| **Remove item** | `items.splice(idx, 1); setItems(items)` | `setItems((prev) => prev.filter((x) => x.id !== id))` |
| **Update object field** | `user.name = 'Ada'; setUser(user)` | `setUser((prev) => ({ ...prev, name: 'Ada' }))` |

### Functional State Updates
Whenever the next state depends on the previous state, **always** pass an updater function `setState((prev) => ...)` so rapid batched clicks never read stale closure values:

```jsx
const [favorites, setFavorites] = useState([]);

function handleToggleFavorite(meetupId) {
  setFavorites((prev) =>
    prev.includes(meetupId)
      ? prev.filter((id) => id !== meetupId)
      : [...prev, meetupId]
  );
}
```

### Try It: Immutable Array State Logic
Run this pure JavaScript simulation in the Playground to verify immutability without mutating the source array:

```javascript
function toggleFavorite(prevList, itemId) {
  return prevList.includes(itemId)
    ? prevList.filter((id) => id !== itemId)
    : [...prevList, itemId];
}

const initial = ['m1', 'm2'];
const added = toggleFavorite(initial, 'm3');
const removed = toggleFavorite(added, 'm1');

console.log('Original untouched:', initial);
console.log('After add m3:', added);
console.log('After remove m1:', removed);
```

## 3. Side Effects (`useEffect`) & Avoiding Infinite Loops

Use `useEffect` strictly to **synchronize with external systems** (browser APIs, timers, WebSockets, client-side fetches)—never to derive values you can compute directly during render!

```jsx
import { useEffect, useState } from 'react';

export function LiveMeetupFeed({ city }) {
  const [meetups, setMeetups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);

    fetch(`/api/meetups?city=${encodeURIComponent(city)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        setMeetups(data.items);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });

    // Cleanup cancels stale requests when `city` changes or component unmounts
    return () => controller.abort();
  }, [city]);

  if (loading) return <p>Loading meetups...</p>;
  return <ul>{meetups.map((m) => <li key={m.id}>{m.title}</li>)}</ul>;
}
```

> **Common Pitfall:** Omitting the dependency array (`useEffect(() => { setState(...); })`) causes an **infinite render loop** because every state update triggers another render and another effect!

## 4. Sharing App-Wide State with React Context

When 5 nested layers need access to `favorites`, `theme`, or `authSession`, passing props through every intermediate component (**prop drilling**) becomes fragile. React Context provides direct access:

```jsx
import { createContext, useContext, useState } from 'react';

const FavoritesContext = createContext({
  favorites: [],
  toggleFavorite: () => {},
});

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState([]);
  const toggleFavorite = (id) =>
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export const useFavorites = () => useContext(FavoritesContext);
```

## Exercises

### Exercise: Level 1

1. Explain why calling `arr.push(x)` followed by `setArr(arr)` fails to trigger a React re-render.
2. Refactor a `useEffect` fetch call to include an `AbortController` cleanup function so rapid filter changes never overwrite newer results with stale responses.
3. Open the **Exercises** tab and solve the **Immutable Favorites Toggle** auto-graded challenge (`toggleFavorite(prevList, itemId)`).
