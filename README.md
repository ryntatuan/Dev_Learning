# JS Learning Hub

Interactive 30-day JavaScript learning platform built with zero-build Vanilla HTML/CSS/ES Modules on top of the *30 Days Of JavaScript* curriculum.

## Features
- **Step-by-Step Focus & Full Page Mode**: Cleanly parsed 30-day lessons with segmented progress, accordions, and table of contents.
- **Live JS Playground**: Isolated Web Worker execution with infinite-loop protection, auto-synced per step/task.
- **Auto-Graded Challenges & Quick Quizzes**: 35 unit-tested challenges (Days 01–20) with progressive hints and 90 quiz questions (Days 01–30).
- **DOM Live Studio**: 3-tab (`HTML` | `CSS` | `JS`) live `<iframe>` preview for Days 21–30.
- **Study Tools**: Capstone tracker, per-day notes, bookmarks, dark/light mode, and JSON export/import backup (`localStorage`).

## Run Locally

Requires Node.js >= 18 (or any static HTTP server):

```bash
npm start
```

Or on Windows, double-click `start.bat`, then open `http://localhost:5500/`.

## Structure

```text
.
├── .github/workflows/deploy.yml  # GitHub Pages auto-deploy
├── .nojekyll                     # Serve .md & static assets directly
├── index.html                    # App shell
├── package.json                  # Local dev scripts (zero dependencies)
├── start.bat                     # Windows quick launcher
├── scripts/serve.mjs             # Local HTTP server with proper MIME types
├── content/
│   ├── lessons/                  # day-01.md .. day-30.md
│   ├── data/                     # countries.js, countries_data.js
│   └── images/                   # Lesson illustrations & banners
├── styles/                       # Design tokens & UI CSS
├── vendor/                       # Offline marked & Prism.js
└── src/                          # ES Modules (config, core, data, ui)
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (`main` branch):
   ```bash
   git init
   git add .
   git commit -m "feat: initial JS Learning Hub"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. On GitHub, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. The included `.github/workflows/deploy.yml` workflow deploys automatically on every push to `main`.
