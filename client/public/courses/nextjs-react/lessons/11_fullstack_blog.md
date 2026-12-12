# Module 11: Complete Fullstack Blog A-to-Z

## Reading Markdown Posts with Frontmatter

Static Markdown blogs store each post as `posts/<slug>.md` with YAML frontmatter (`title`, `date`, `excerpt`, `isFeatured`) parsed server-side inside `getStaticProps`:

```js
function parseFrontmatter(rawMd) {
  const match = rawMd.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: rawMd.trim() };
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '');
    data[key] = val === 'true' ? true : val === 'false' ? false : val;
  }
  return { data, content: match[2].trim() };
}

console.log(parseFrontmatter('---\ntitle: Hello Next\nisFeatured: true\n---\n# Body'));
```

## Custom Markdown Renderers & React Portals

- Override `react-markdown` renderers so Markdown images render with `next/image` and fenced code blocks render syntax-highlighted.
- Render notification banners via `ReactDOM.createPortal(ui, document.getElementById('notifications'))` targeting a root container defined in `pages/_document.js`.

## Exercises

### Exercise: Level 1

1. Write `parseFrontmatter(rawMd)` extracting frontmatter key-value pairs and body Markdown cleanly.
2. Sort blog posts newest-first by `date` and filter `isFeatured === true` for the homepage.
3. Explain why `ReactDOM.createPortal` keeps notification/modal markup semantically clean outside nested containers.
