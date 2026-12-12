# Module 02: React Refresher (Components, Props, State & Hooks)

## Components, Props & Composition

React UIs are trees of composable functions returning JSX. Parent components pass read-only **props** down (including `props.children` for wrapper cards) and receive updates via callback props:

```jsx
function Card({ title, children }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
```

## Managing Local State & Functional Updates

Whenever new state depends on previous state, pass an updater callback to `setState` so React never reads stale closures:

```js
function toggleFavorite(prevList, itemId) {
  return prevList.includes(itemId)
    ? prevList.filter((id) => id !== itemId)
    : [...prevList, itemId];
}

let favs = [];
favs = toggleFavorite(favs, 'meetup-1');
favs = toggleFavorite(favs, 'meetup-2');
favs = toggleFavorite(favs, 'meetup-1');
console.log('Favorites:', favs); // ['meetup-2']
```

## Side Effects (`useEffect`), Forms & CSS Modules

- Scope styles cleanly per component using `Component.module.css` so class names never collide globally.
- Run HTTP data fetches inside `useEffect(() => { ... }, [deps])` and always specify an accurate dependency array to prevent infinite request loops.
- Share cross-tree state (like Favorites or Theme) via `React.createContext()` + `useContext()`.

## Exercises

### Exercise: Level 1

1. Write an immutable `toggleFavorite(prevList, itemId)` helper that adds or removes `itemId` without mutating `prevList`.
2. Build a wrapper `<Card>` component rendering `props.children` styled via CSS Modules.
3. Explain why passing `(prev) => prev + 1` to `useState` avoids stale state bugs during rapid updates.
