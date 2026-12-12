# Kế hoạch Kiến trúc & Triển khai Chi tiết (v2.0): **Dev Learning Hub**
*(Nền tảng Học Tập Đa Khóa Học, Đồng bộ Cloud, Sổ cái XP Chống Gian Lận, Thi Đua & Spaced Repetition)*

> **Trạng thái tài liệu:** Bản thiết kế kỹ thuật sẵn sàng để code (**Implementation-Ready Blueprint v2.0**).
> **Cơ sở tổng hợp:**
> 1. Đối chiếu trực tiếp codebase thực tế của **3 dự án**: `10.JS_Learning` (30 bài JS, 35 challenges, 90 quizzes, 10 DOM templates), `2.Education` (React 19 + Vite 6 + Zustand 5 + Supabase + migration `0004`, `0020`), và `3.BAPM_Knowledge` (52 units, 191 lessons, 2.249 steps, 984 questions, 2.377 thuật ngữ song ngữ EN/VI).
> 2. Giải quyết **100% các điểm P0 (6/6) và P1 (7/7)** từ tài liệu phản biện `MULTI_COURSE_HUB_PLAN_FEEDBACK.md`.
> 3. Chắt lọc mô hình kiến trúc & tâm lý học hành vi từ **6 nền tảng học tập lớn nhất thế giới**: **Duolingo**, **Exercism**, **Boot.dev**, **freeCodeCamp**, **Brilliant**, và **LeetCode**.

---

## 1. Tinh hoa từ các Nền tảng Học tập Lớn Nhất Thế giới & Triết lý Thiết kế

| Nền tảng tham chiếu | Mô hình cốt lõi học hỏi | Cách áp dụng cụ thể vào **Dev Learning Hub** |
| :--- | :--- | :--- |
| **Duolingo** *(Retention & Leagues)* | Vòng lặp thói quen: **Streak** + **Streak Freeze** (sink tiêu tiền tệ chống lạm phát), **Weekly Leagues** chia bảng nhỏ (~30 người) để cạnh tranh vừa sức, thuật toán ôn tập theo đường cong quên lãng. | • Giải đấu tuần 5 hạng (`Bronze → Master`), cohort tối đa 30 người (Top 10 thăng hạng, Bottom 5 giáng hạng, bot hỗ trợ có nhãn `[Pacer]` minh bạch).<br>• Dùng **Credits** mua **Streak Freeze** (tối đa 2) + Danh hiệu/Khung Avatar.<br>• **Spaced Repetition** (`1d → 3d → 7d → 14d → Mastered`) cho mọi câu Quiz làm sai. |
| **freeCodeCamp & Exercism** *(Multi-Track Content-as-Data)* | Giáo trình khai báo bằng JSON/Markdown phân cấp (`superblock → block → challenge` / `config.json`), tách rời hoàn toàn khỏi UI, có **CI Schema Validator** chặn lỗi dữ liệu trước khi deploy. | • Toàn bộ khóa học đặt tại `client/public/courses/<courseId>/` với `registry.json` & `course.json` tường minh.<br>• Hỗ trợ cả bài học **Markdown** (`js-30-days`) lẫn **Structured Step JSON** (`bapm-knowledge`).<br>• Script `npm run validate:content` chạy tự động trong GitHub Actions CI. |
| **Boot.dev & LeetCode** *(Server-Authoritative XP & Sandboxes)* | Client **không bao giờ** tự cộng điểm; chỉ gửi sự kiện hoàn thành, server đối chiếu sổ cái (`xp_events`) để thưởng. Thực thi code trong sandbox cô lập theo từng ngôn ngữ. | • Tách bảng `user_stats` (chỉ đọc từ client) khỏi `profiles` + sổ cái `xp_events` (`UNIQUE(user_id, event_type, ref_id)`) + RPC `SECURITY DEFINER`.<br>• Kiến trúc Pluggable Runner: `js-worker`, `dom-preview`, `pyodide` (Python WASM), `go-external`, `none` (Knowledge). |
| **Brilliant** *(Micro-Stepping & Visual Mental Models)* | Mỗi màn hình chỉ truyền tải **1 khái niệm (3–5 phút)** kèm sơ đồ trực quan và kiểm tra nhanh ngay lập tức để giảm tải nhận thức (Cognitive Load). | • Mọi bài học đều hiển thị theo **Step Mode** có ID bước ổn định (`stepId`), hỗ trợ vẽ sơ đồ **Mermaid**, khối **Case Study thực tế**, **Key Takeaways**, và chuyển đổi song ngữ `EN / VI` (cho khóa có bản dịch như BAPM). |

### Cam kết Công nghệ & Phạm vi Trung thực
- **Tech Stack**: `React 19.2` + `Vite 6.2` + `React Router 7` + `Zustand 5` + `Supabase Cloud` (Auth, PostgreSQL, RLS, RPC) + `Lucide React` + `Recharts` + `Framer Motion` + `Vitest` + `Oxlint` + Deploy **Vercel**.
- **Mô hình lưu trữ & kết nối**: **Local Guest Mode + Online Cloud Sync** (trung thực về phạm vi: hỗ trợ học mượt không cần đăng nhập qua `localStorage`, đồng bộ lên Supabase khi online kèm hàng đợi retry nhẹ khi rớt mạng tạm thời; **không** over-engineer Service Worker/PWA offline toàn phần ở giai đoạn hiện tại).

---

## 2. Ma trận Giải quyết Toàn bộ Feedback (`P0` & `P1` Traceability)

| Mã | Vấn đề trong bản cũ | Giải pháp chốt trong v2.0 | Mục chi tiết |
| :--- | :--- | :--- | :---: |
| **P0-1** | `weekly_leaderboard` dùng `id TEXT PK` làm tuần sau đè tuần trước. | Đổi sang `PRIMARY KEY (entry_id, week_key)` + index xếp hạng `(week_key, tier, weekly_xp DESC, updated_at ASC)` + hàm chốt tuần idempotent `ensure_week_rollover()`. | §5.2, §5.4 |
| **P0-2** | `profiles` chứa `xp/credits` khiến user tự `UPDATE` được; thiếu sổ cái chống gửi trùng; sót bài học `0020` của `2.Education`. | Tách hẳn sang bảng `user_stats` (client chỉ có quyền `SELECT`), thêm sổ cái `xp_events` (`UNIQUE (user_id, event_type, ref_id)`), trigger chặn spam/trần bất thường (`reward_anomalies` từ `2.Education/0020`), toàn bộ thưởng/mua/unlock đi qua RPC tính giờ theo server (`Asia/Ho_Chi_Minh`). | §5.1–§5.4 |
| **P0-3** | `courses/` nằm ngoài `client/` sẽ 404 trên Vite dev và thiếu trong `client/dist`. | Đặt chuẩn tại **`client/public/courses/`** (Vite tự serve ở `/courses/...` lúc dev và tự đóng gói vào `client/dist/courses/` lúc build, 0 plugin phụ). Mọi tài nguyên đi qua hàm duy nhất `courseAssetUrl(courseId, relPath)`. | §3.1, §3.2 |
| **P0-4** | Đổi từ GitHub Pages sang Vercel khác origin làm mất `localStorage` cũ; workflow Pages cũ sẽ hỏng. | Chốt **Vercel** là nền tảng deploy chính; thay `deploy.yml` bằng `ci.yml` (lint + validate + test + build). Xây **Migration Bridge**: hỗ trợ 1-click Import file JSON backup từ app cũ (`jsLearningHub_v1`) + auto-import nếu còn cùng origin. | §6.3, §8 |
| **P0-5** | `markdownProcessor` hardcode `lesson.day`, regex `Day \d+`, `window.marked`, `stepIndex` dễ vỡ tiến độ; thiếu `CapstoneTracker` trong cây React. | Refactor sang `contentEngine`: cache theo `courseId:lessonId`, `lessonId` dạng chuỗi, **`stepId` ổn định theo slug tiêu đề** (`day-05--slice-array-elements`), đọc quy ước tách bài từ `course.json`, dùng ESM `marked` + `dompurify` + `prismjs`, hỗ trợ cả `markdown` lẫn `structured-json`, đưa `CapstoneTracker.jsx` vào kiến trúc. | §4.2, §4.3 |
| **P0-6** | `3.BAPM_Knowledge` có 52 units, 191 bài, 2.249 steps, 984 câu hỏi ở JSON/Python, không phải Markdown copy tay. | Tách riêng **Phase 5a**: viết script `scripts/etl-bapm.mjs` chuyển đổi trực tiếp `curriculum_index.json` + `canonical/units/*.json` + `questions/*.json` + `glossary_vi.json` sang `client/public/courses/bapm-knowledge/` có kiểm tra schema tự động, xử lý unit dùng chung `SHARED_CORE`. | §4.5, §8 |
| **P1-1** | Media nặng ~103.6 MB (59.7 MB GIF, 31.6 MB video), git repo ~96.8 MiB. | Xóa ngay 2 file video không sử dụng (`dom_min_project_solar_system_day_4.1.mp4` & `.mkv` → **giảm ngay 31.6 MB**), tối ưu ảnh/GIF lớn, bắt buộc `loading="lazy" decoding="async"`, đặt ngân sách bundle JS đầu tiên `< 180 KB gzip`. | §3.3 |
| **P1-2** | Quy tắc merge Guest → Cloud mơ hồ; nguy cơ lộ dữ liệu trên máy dùng chung. | Định nghĩa bảng quy tắc merge từng trường; tách key local `devHub_guest_v2` và `devHub_user_<uid>_v2` (xóa cache user khi logout); hỏi xác nhận trước khi merge Guest vào tài khoản vừa đăng nhập; XP không bao giờ merge số tổng từ client mà replay qua `xp_events`. | §6.1, §6.2 |
| **P1-3** | Thiếu công thức Level, quy tắc League, nhãn Bot, sink tiêu Credits, nguồn Heatmap. | Công thức Level tường minh, cohort 30 người, tie-break rõ ràng, bot gắn nhãn `[Pacer]`, sink **Streak Freeze**, Heatmap truy vấn từ `xp_events`, Spaced Repetition có unique key + index. | §7.1–§7.4 |
| **P1-4** | Thiếu trình kiểm tra schema nội dung; `answerIndex` lệch với `correct_answer TEXT`. | Chốt chuẩn đáp án theo `option.id` (`"a"`, `"b"`, `"c"`, `"d"`) và `correctOptionId` xuyên suốt JSON & DB; viết `scripts/validate-content.mjs` chặn lỗi trong CI; hỗ trợ `status: "planned"` cho khóa chưa mở. | §4.1, §4.4 |
| **P1-5** | Test Vitest trên Node không chạy được Web Worker/DOM; thiếu test tấn công RLS. | Dùng `vitest` + `happy-dom` cho content engine/store, test runner cho 35 bài JS, và `scripts/test-rls.sql` kiểm chứng các kịch bản tấn công ghi trực tiếp vào `user_stats`, `weekly_leaderboard`, `user_achievements` và replay `award_learning_event`. | §9.1 |
| **P1-6** | Chưa rõ chiến lược deploy, `.env.example`, xử lý Supabase pause/mất mạng. | Cung cấp `.env.example`, `ErrorBoundary` + banner trạng thái Sync/Offline nhẹ, hướng dẫn chống pause Supabase Free Tier và runbook chạy migrations. | §3.1, §9.2 |
| **P1-7** | Thiếu đặc tả mobile split-screen, a11y, ngôn ngữ UI vs nội dung, bản quyền giáo trình gốc. | Mobile tự chuyển sang 1 cột + Bottom/Slide Drawer cho Playground; UI khung bằng **Tiếng Việt**, nội dung bài học theo `contentLang` từng khóa (`en` / `vi` / `bilingual`); trang 404 khóa/bài; hiển thị rõ `attribution` & MIT License của tác giả gốc (Asabeneh Yetayeh). | §4.1, §7.5 |

---

## 3. Cấu trúc Monorepo Chuẩn Hóa & Quản lý Tài nguyên

### 3.1. Cây thư mục toàn dự án (`D:\1.Jobs\6.PersonalProject\10.JS_Learning`)

```text
Dev_Learning/
├── vercel.json                        # Build client/ -> client/dist + SPA rewrite
├── package.json                       # Workspace scripts: dev, build, lint, test, validate:content, etl:bapm
├── .gitignore
├── README.md
├── MULTI_COURSE_HUB_PLAN.md
├── MULTI_COURSE_HUB_PLAN_FEEDBACK.md
│
├── .github/
│   └── workflows/
│       └── ci.yml                     # Chạy Oxlint + validate:content + Vitest + Vite build trên mỗi PR/push
│
├── scripts/
│   ├── validate-content.mjs           # [CI Gate] Kiểm tra JSON schema, trùng ID, thiếu file .md/ảnh, đáp án quiz
│   ├── migrate-js-course.mjs          # Chuyển dữ liệu JS hiện tại sang client/public/courses/js-30-days/
│   ├── etl-bapm.mjs                   # [Phase 5a] ETL từ ../3.BAPM_Knowledge/knowledge_base sang bapm-knowledge/
│   └── test-rls.sql                   # Bộ kịch bản SQL kiểm thử xâm nhập RLS & tính idempotent của RPC
│
├── supabase/
│   └── migrations/
│       ├── 0001_core_and_stats.sql    # profiles, user_stats, user_course_progress, user_mistakes + RLS
│       ├── 0002_ledger_and_shop.sql   # xp_events, reward_anomalies, daily_quests, user_inventory, user_achievements + RPC
│       └── 0003_leagues_rollover.sql  # league_weeks, weekly_leaderboard + ensure_week_rollover()
│
└── client/                            # Vite 6 + React 19 Application Root
    ├── package.json
    ├── vite.config.js
    ├── .env.example                   # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
    ├── index.html
    ├── public/
    │   └── courses/                   # [P0-3] Nơi chứa toàn bộ khóa học — serve trực tiếp ở /courses/...
    │       ├── registry.json
    │       ├── js-30-days/
    │       │   ├── course.json
    │       │   ├── lessons/           # day-01.md .. day-30.md
    │       │   ├── data/              # countries.js, countries_data.js
    │       │   ├── images/            # Đã dọn bỏ 2 file video thừa (-31.6 MB)
    │       │   ├── challenges.json    # 35 thử thách auto-grade (chuẩn hóa JSON)
    │       │   ├── dom-templates.json # 10 template DOM Live Studio (Day 21–30)
    │       │   └── quizzes.json       # 90 câu hỏi chuẩn hóa option ID ("a".."d")
    │       └── bapm-knowledge/        # Sinh tự động bởi scripts/etl-bapm.mjs ở Phase 5a
    │           ├── course.json
    │           ├── units/             # JSON bài học song ngữ EN/VI + Mermaid + Case Study
    │           ├── quizzes/           # Ngân hàng câu hỏi theo unit
    │           └── glossary.json      # Từ điển thuật ngữ BA/PM
    └── src/
        ├── main.jsx
        ├── App.jsx                    # ErrorBoundary + Router + Auth/Sync Bootstrap
        ├── styles/
        │   ├── tokens.css             # Hệ thống biến màu Zinc Dark/Light, spacing, focus-visible, reduced-motion
        │   ├── markdown.css           # Typography bài đọc, bảng, blockquote, code cards, Prism tokens
        │   └── app.css                # Layout responsive, Split-Screen, Mobile Drawer
        ├── config/
        │   ├── supabase.js            # Khởi tạo Supabase client (isCloudEnabled = Boolean(url && key))
        │   ├── gamificationRules.js   # Hằng số hiển thị Level curve, Badges, Titles, League tiers
        │   └── assetUrl.js            # Hàm duy nhất courseAssetUrl(courseId, relPath)
        ├── engines/
        │   ├── contentEngine.js       # Parse cả Markdown lẫn Structured-JSON ->統一 LessonViewModel (stable stepId)
        │   ├── sandboxRunner.js       # Web Worker chạy JS + runWithTests (timeout 3.5s chống lặp vô tận)
        │   ├── testRunner.js          # Bộ hàm assertEqual, assertDeepEqual, assertTrue, assertType, assertIncludes
        │   └── pyodideRunner.js       # [Phase 5b] Lazy-load Pyodide v0.27.x từ CDN chạy Python trong Web Worker
        ├── services/
        │   ├── courseService.js       # Fetch + in-memory cache (key = courseId:lessonId) cho registry/course/lesson
        │   ├── syncService.js         # Hydrate, Merge Guest -> Cloud theo bảng quy tắc, Outbox retry nhẹ
        │   └── rpcService.js          # Gọi award_learning_event, claim_daily_chest, purchase_shop_item, submit_quiz_attempt
        ├── store/
        │   ├── useAuthStore.js        # Session, profile, user_stats, login/logout (xóa cache user khi logout)
        │   ├── useLearningStore.js    # Tiến độ học tập đa khóa, notes (kèm updatedAt), bookmarks, saved_code
        │   └── useGameStore.js        # Quests, Leaderboard, Mistakes, Inventory, Achievements, Sync status
        ├── components/
        │   ├── layout/                # AppShell, Sidebar (CourseSwitcher + TrackList), Topbar, SyncStatusBadge
        │   ├── reader/                # StepReader, FullPageReader, MermaidBlock, BilingualToggle, AttributionFooter
        │   ├── practice/              # SandboxDrawer, AutoGradePanel, BookTaskPanel, DomLiveStudio, CapstoneTracker
        │   ├── quiz/                  # QuizView (lưu đáp án theo option.id, tự đẩy câu sai vào Mistakes)
        │   ├── gamification/          # XpLevelPill, DailyQuestsPopover, ChestRewardModal, LeagueTable, ActivityHeatmap
        │   ├── modals/                # AuthModal, GuestMergeConfirmModal, NotesBookmarksBackupModal
        │   └── common/                # ErrorBoundary, NotFoundState, EmptyCourseState
        ├── pages/
        │   ├── HubHomePage.jsx        # `/` — Danh sách khóa học, Tiếp tục học, Quests hôm nay, Heatmap 365 ngày
        │   ├── CourseLearnPage.jsx    # `/courses/:courseId/lessons/:lessonId` — Không gian học chính
        │   ├── CourseCapstonePage.jsx # `/courses/:courseId/capstone` — Dự án tổng hợp (nếu hasCapstone = true)
        │   ├── LeaderboardPage.jsx    # `/leaderboard` — Giải đấu tuần 5 hạng & lịch sử Cúp
        │   ├── MistakesPage.jsx       # `/review` — Ôn tập ngắt quãng Spaced Repetition
        │   ├── ShopProfilePage.jsx    # `/profile` — Hồ sơ, Huy hiệu, Cửa hàng Streak Freeze & Danh hiệu, Backup JSON
        │   └── NotFoundPage.jsx       # `*` — Trang 404 điều hướng an toàn về Hub
        └── __tests__/
            ├── contentEngine.test.js  # Test tách step, stable stepId, rewrite ảnh cho cả JS & BAPM
            ├── mergeRules.test.js     # Test hợp nhất Guest -> Cloud & cách ly tài khoản khi logout
            └── challenges.test.js     # Kiểm tra toàn bộ 35 bài JS solutions pass 79 unit tests
```

### 3.2. Chuẩn hóa Đường dẫn Tài nguyên (`courseAssetUrl`)
Mọi lệnh `fetch()` và đường dẫn ảnh trong toàn bộ ứng dụng **bắt buộc** đi qua 1 hàm duy nhất tại `client/src/config/assetUrl.js`:
```js
export function courseAssetUrl(courseId, relativePath = '') {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const cleanRel = String(relativePath).replace(/^\.?\//, '');
  return `${base}courses/${encodeURIComponent(courseId)}/${cleanRel}`;
}
```
- Không còn bất kỳ chỗ nào hardcode `./content/images/` hay `../25_Day_...`.
- Hoạt động đồng nhất 100% trên `vite dev` (`/`), Vercel (`/`), và cả subpath nếu deploy thử nghiệm.

### 3.3. Tối ưu Dung lượng Media & Ngân sách Hiệu năng (`P1-1`)
- **Dọn dẹp ngay ở Phase 0**: Xóa 2 file video không được tham chiếu trong bất kỳ bài học nào (`dom_min_project_solar_system_day_4.1.mp4` và `.mkv`), giảm ngay **31.6 MB** khỏi git tree mới / thư mục `public/courses/`.
- **Tối ưu hiển thị**: Mọi thẻ `<img>` do `contentEngine` sinh ra tự động gắn `loading="lazy" decoding="async"`.
- **Code Splitting & Budget**:
  - Tách chunk trong `vite.config.js`: `react-vendor`, `supabase`, `charts` (`recharts` chỉ tải ở `/profile` và `/`), `mermaid` (chỉ dynamic-import khi bài học có sơ đồ Mermaid), `pyodide` (chỉ tải từ CDN đã ghim phiên bản `v0.27.2` khi mở khóa Python).
  - **Ngân sách hiệu năng**: Gói JS khởi tạo của route học bài `< 180 KB` (gzipped).

---

## 4. Hợp đồng Dữ liệu Nội dung & Multi-Course Engine

### 4.1. Schema `registry.json` & `course.json`

**`client/public/courses/registry.json`**:
```json
{
  "schemaVersion": 1,
  "courses": [
    {
      "id": "js-30-days",
      "status": "published",
      "title": "30 Days Of JavaScript",
      "shortTitle": "JavaScript",
      "category": "Programming",
      "contentLang": "en",
      "runnerType": "js-worker",
      "accentColor": "#f7df1e",
      "totalLessons": 30,
      "estimatedHours": 45,
      "description": "Master modern JavaScript from scratch with interactive worker sandbox, 35 auto-graded challenges, 90 quizzes, and 10 DOM live projects.",
      "attribution": {
        "author": "Asabeneh Yetayeh",
        "sourceName": "30-Days-Of-JavaScript",
        "sourceUrl": "https://github.com/Asabeneh/30-Days-Of-JavaScript",
        "license": "MIT"
      }
    },
    {
      "id": "bapm-knowledge",
      "status": "planned",
      "title": "BA & PM Knowledge Hub (BABOK / PMBOK / Agile)",
      "shortTitle": "BAPM Knowledge",
      "category": "Product & BA",
      "contentLang": "bilingual",
      "runnerType": "none",
      "accentColor": "#3b82f6",
      "totalLessons": 191,
      "estimatedHours": 60,
      "description": "Structured BABOK v3, PMBOK 6/7, Agile/Scrum, Technical BA & IIBA/PMP exam prep with bilingual EN/VI cards and Mermaid diagrams."
    },
    {
      "id": "python-basics",
      "status": "planned",
      "title": "Python Fundamentals",
      "shortTitle": "Python",
      "category": "Programming",
      "contentLang": "en",
      "runnerType": "pyodide",
      "accentColor": "#22c55e",
      "totalLessons": 0,
      "estimatedHours": 25,
      "description": "Learn Python syntax, data structures, and scripting directly in the browser via WebAssembly."
    },
    {
      "id": "golang-basics",
      "status": "planned",
      "title": "Go Lang Essentials",
      "shortTitle": "Go Lang",
      "category": "Programming",
      "contentLang": "en",
      "runnerType": "go-external",
      "accentColor": "#06b6d4",
      "totalLessons": 0,
      "estimatedHours": 25,
      "description": "Types, interfaces, concurrency with goroutines & channels for backend engineering."
    }
  ]
}
```
> Khóa có `"status": "planned"` hiển thị thẻ *"Coming Soon"* trên Hub Home (không cho bấm vào trang rỗng) và ẩn khỏi dropdown Course Switcher cho đến khi chuyển sang `"published"`.

**`client/public/courses/<courseId>/course.json`**:
```json
{
  "schemaVersion": 1,
  "id": "js-30-days",
  "title": "30 Days Of JavaScript",
  "format": "markdown",
  "contentLang": "en",
  "runnerType": "js-worker",
  "hasAutoGrader": true,
  "hasDomStudio": true,
  "hasCapstone": true,
  "sharedDatasets": {
    "countries": "data/countries_data.js"
  },
  "markdownConventions": {
    "stripBeforeHeadingPattern": "^#\\s+(?:📔\\s*)?Day\\s+\\d+.*$",
    "exerciseHeadingPattern": "^#{1,2}\\s*(?:💻\\s*)?(?:Day\\s+\\d+\\s*:\\s*)?Exercises?\\b.*$",
    "stripNavPattern": "^\\[(?:<<\\s*)?Day\\s+\\d+.*?\\)\\s*(?:\\|\\s*\\[Day\\s+\\d+.*?\\))?$"
  },
  "tracks": [
    { "id": "foundations", "title": "Track 1: Foundations (Day 01–08)" }
  ],
  "lessons": [
    {
      "id": "day-01",
      "order": 1,
      "trackId": "foundations",
      "title": "Introduction",
      "keywords": ["setup", "node", "console", "variables", "comments"],
      "sourcePath": "lessons/day-01.md",
      "domStudio": false
    }
  ]
}
```

### 4.2. Thiết kế `contentEngine.js` Đa Định Dạng & `stepId` Ổn Định (`P0-5`)
1. **Cache đa khóa học**: Khóa bộ nhớ đệm luôn là `${courseId}:${lessonId}`.
2. **Không dùng `stepIndex` để lưu tiến độ**:
   - Mỗi bước sinh ra một **`stepId` định danh ổn định**: `${lessonId}--${slugify(stepTitle)}` (nếu trong cùng 1 bài có 2 mục trùng tên thì hậu tố `-2`, `-3`).
   - Nhờ vậy, khi sửa nội dung hoặc chèn thêm 1 mục mới vào giữa bài học, toàn bộ `completedSteps` và `bookmarks` đã đồng bộ trên Supabase vẫn trỏ đúng mục kiến thức, không bị trượt chỉ số.
3. **Hỗ trợ 2 bộ nạp (Adapters) xuất ra cùng một `LessonViewModel`**:
   - **Markdown Adapter (`format: "markdown"`)**: Dùng ESM `marked` + `DOMPurify.sanitize` + `Prism`, đọc regex tùy chỉnh từ `course.markdownConventions` (nếu khóa Markdown bình thường không khai báo `markdownConventions`, engine giữ nguyên toàn bộ từ đầu file và tách step theo `H2`/`H3` chuẩn mà không đòi chữ `"Day N"`), viết lại ảnh qua `courseAssetUrl(courseId, 'images/...')`.
   - **Structured JSON Adapter (`format: "structured-json"`)**: Dành cho `bapm-knowledge` và các khóa biên soạn mới — nạp trực tiếp mảng `steps[]` đã chia sẵn (`stepId`, `heading`, `heading_vi`, `content`, `content_vi`), khối `key_takeaways`, `real_world_example`, và `mermaid_diagram` mà không cần ép chuyển sang Markdown thô làm mất cấu trúc song ngữ.

### 4.3. Ma trận Pluggable Runner (`runnerType`)
| `runnerType` | Khung bên phải (Split-Screen) | Chế độ Bài tập |
| :--- | :--- | :--- |
| **`js-worker`** | Mở **Live JS Playground** (Web Worker cô lập), tự đồng bộ code mẫu theo `stepId`. | Tab `Auto-Grade` (Day 01–20), `DOM Studio` 3 tab HTML/CSS/JS (khi `lesson.domStudio === true` ở Day 21–30), `1 Task / View` & `All Tasks`. |
| **`none`** | **Ẩn hoàn toàn Playground**; khung đọc căn giữa thoáng mắt (`max-width: 820px`), mở rộng không gian cho sơ đồ Mermaid & bảng so sánh. | Ẩn tab Code Exercises; tập trung vào **Case Study**, **Quick Quiz** và **Ôn tập Lỗi sai (SRS)**. |
| **`pyodide`** | Mở **Python Playground** (chạy Pyodide v0.27.2 trong Web Worker, bắt `stdout`/`stderr`). | Chạy bài tập Python chấm tự động bằng `assert` ngay trên trình duyệt. |
| **`go-external`** | Khung đọc code Go có highlight + nút **Copy & Open in Go Playground** (`play.golang.org`). | Trắc nghiệm đọc hiểu code & bài tập tự kiểm tra. |

### 4.4. Chuẩn hóa Đáp án Quiz Canonical (`P1-4`)
Loại bỏ `answerIndex` thuần số để tránh lệch dữ liệu trong `user_mistakes` khi đảo thứ tự đáp án:
```json
{
  "id": "js-d01-q1",
  "lessonId": "day-01",
  "question": "What does typeof null evaluate to in JavaScript?",
  "question_vi": null,
  "options": [
    { "id": "a", "text": "\"null\"" },
    { "id": "b", "text": "\"undefined\"" },
    { "id": "c", "text": "\"object\"" },
    { "id": "d", "text": "\"boolean\"" }
  ],
  "correctOptionId": "c",
  "explanation": "Due to a historic bug in JS, typeof null returns \"object\".",
  "explanation_vi": null
}
```
Script `scripts/validate-content.mjs` kiểm tra bắt buộc: mọi ID là duy nhất, mọi `sourcePath` và ảnh tồn tại trên đĩa, mọi `correctOptionId` khớp với một `options[].id`, và toàn bộ đáp án mẫu của `challenges.json` pass 100% test cases.

### 4.5. Thiết kế Pipeline ETL cho `3.BAPM_Knowledge` (`P0-6` — Phase 5a)
Qua đối chiếu trực tiếp `../3.BAPM_Knowledge/knowledge_base/`:
- Nguồn dữ liệu gồm `curriculum_index.json` (4 modules: `CORE_BA`, `CORE_PM`, `DOMAIN_ELECTIVES`, `INTERVIEW_STUDIO`), **52 file** trong `canonical/units/*.json` (191 bài, 2.249 `THEORY_CARD` steps song ngữ `EN/VI`, có sẵn `key_takeaways`, `mermaid_diagram`, `real_world_example`), **984 câu hỏi** trong `canonical/questions/*.json` (song ngữ `question`/`question_vi`, `options[].label` `"A".."D"`, `correct_index`, `explanation`/`explanation_vi`), và `canonical/glossary_vi.json` (2.377 thuật ngữ).
- **Quy tắc ETL (`scripts/etl-bapm.mjs`)**:
  1. **Xử lý `SHARED_CORE` không nhân bản**: Các unit dùng chung (`AGILE-UNIT-1..6`, `TECH-UNIT-1..4`) đang xuất hiện ở cả `CORE_BA` và `CORE_PM` trong `curriculum_index.json`. Script ETL gom thành 5 Track độc lập trong `course.json` (`Core BA`, `Core PM`, `Shared Agile & Tech`, `Domain & Data Electives`, `Interview Studio`) để mỗi `lesson_id` (`AG-U1-L1`...) chỉ xuất hiện **đúng 1 lần**, tiến độ học không bị đếm kép.
  2. **Chuyển đổi câu hỏi**: Ánh xạ `label: "A"|"B"|"C"|"D"` + `correct_index` sang `options[].id: "a"|"b"|"c"|"d"` và `correctOptionId` chuẩn của Hub; phân bổ câu hỏi chỉ có `unit_id` (`lesson_id: null`) vào bài tổng kết cuối Unit hoặc bộ đề luyện tập theo Unit.
  3. **Idempotent & Có kiểm chứng**: Chạy `npm run etl:bapm && npm run validate:content` sinh lại toàn bộ `client/public/courses/bapm-knowledge/` sạch sẽ mà không sửa tay bất kỳ file nào.

---

## 5. Kiến trúc Database Supabase, Sổ cái XP & Bảo mật RLS/RPC

> **Nguyên tắc vàng rút từ `2.Education` (migrations `0001`, `0004`, `0012`, `0020`)**:
> Anon key nằm công khai trên trình duyệt → coi mọi request trực tiếp từ Supabase JS client là **untrusted**. Client **chỉ được phép ghi** dữ liệu cá nhân không mang tính xếp hạng (tên hiển thị, tiến độ đọc, ghi chú, code nháp). Mọi con số liên quan đến **XP, Credits, Level, Streak, League, Huy hiệu, Rương thưởng** bắt buộc nằm ở bảng **chỉ đọc (`SELECT`-only)** và chỉ được thay đổi bởi các hàm **RPC `SECURITY DEFINER`**.

### 5.1. Tách Bảng Hồ sơ (`profiles`) và Bảng Chỉ số (`user_stats`) (`P0-2`)

```sql
-- 1. Hồ sơ công khai tối giản (KHÔNG lưu email để tránh lộ PII; user chỉ sửa được tên/avatar/ngôn ngữ)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Learner' CHECK (char_length(display_name) BETWEEN 1 AND 40),
  avatar_url TEXT,
  active_title TEXT NOT NULL DEFAULT 'Apprentice',
  preferred_lang TEXT NOT NULL DEFAULT 'vi' CHECK (preferred_lang IN ('vi', 'en')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS cho profiles: đọc công khai (để hiện tên/avatar trên bảng xếp hạng), chỉ chính chủ mới UPDATE được
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_select_all" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
-- Lưu ý: trigger bổ sung kiểm tra active_title phải nằm trong user_inventory nếu khác 'Apprentice'.

-- 2. Bảng chỉ số game hóa (Client CHỈ ĐƯỢC SELECT — KHÔNG có policy INSERT/UPDATE/DELETE!)
CREATE TABLE public.user_stats (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  xp INT NOT NULL DEFAULT 0 CHECK (xp >= 0),
  credits INT NOT NULL DEFAULT 0 CHECK (credits >= 0),
  level INT NOT NULL DEFAULT 1 CHECK (level >= 1),
  league_tier TEXT NOT NULL DEFAULT 'bronze'
    CHECK (league_tier IN ('bronze', 'silver', 'gold', 'diamond', 'master')),
  current_streak INT NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INT NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  streak_freezes INT NOT NULL DEFAULT 0 CHECK (streak_freezes BETWEEN 0 AND 2),
  last_active_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "user_stats_select_all" ON public.user_stats FOR SELECT USING (true);
-- Trigger on auth.users INSERT tự tạo dòng mặc định cho cả profiles và user_stats.
```

### 5.2. Sổ cái XP (`xp_events`), Giám sát Bất thường & Giải đấu Tuần (`P0-1`, `P0-2`)

```sql
-- 3. Sổ cái sự kiện học tập bất biến (Chống cộng trùng bằng UNIQUE + phục vụ Activity Heatmap)
CREATE TABLE public.xp_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN (
    'step_read', 'lesson_complete', 'challenge_pass', 'quiz_pass', 'mistake_review', 'daily_chest'
  )),
  course_id TEXT,
  ref_id TEXT NOT NULL, -- vd: 'day-05--slice-array-elements', 'day5-c1', '2026-12-12'
  xp_delta INT NOT NULL CHECK (xp_delta > 0 AND xp_delta <= 100),
  credits_delta INT NOT NULL DEFAULT 0 CHECK (credits_delta >= 0 AND credits_delta <= 50),
  event_date DATE NOT NULL, -- Tính theo timezone('Asia/Ho_Chi_Minh', now())::date
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_type, ref_id)
);

CREATE INDEX xp_events_heatmap_idx ON public.xp_events (user_id, event_date DESC);
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "xp_events_select_own" ON public.xp_events FOR SELECT USING (auth.uid() = user_id);

-- 4. Bảng ghi nhận hành vi bất thường (Kế thừa từ 2.Education/0020 — không ai đọc được từ client)
CREATE TABLE public.reward_anomalies (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  detail JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reward_anomalies ENABLE ROW LEVEL SECURITY;

-- 5. Quản lý kỳ chốt giải đấu tuần (Đảm bảo rollover chỉ chạy đúng 1 lần / tuần)
CREATE TABLE public.league_weeks (
  week_key TEXT PRIMARY KEY, -- định dạng ISO week theo giờ VN, vd: '2026-W50'
  settled BOOLEAN NOT NULL DEFAULT FALSE,
  settled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.league_weeks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "league_weeks_select_all" ON public.league_weeks FOR SELECT USING (true);

-- 6. Bảng xếp hạng tuần (Sửa khóa chính thành (entry_id, week_key) — P0-1)
CREATE TABLE public.weekly_leaderboard (
  entry_id TEXT NOT NULL, -- UUID của user hoặc 'pacer_bronze_01'
  week_key TEXT NOT NULL REFERENCES public.league_weeks(week_key) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  cohort_id INT NOT NULL DEFAULT 1, -- Chia bảng tối đa 30 người / cohort
  tier TEXT NOT NULL CHECK (tier IN ('bronze', 'silver', 'gold', 'diamond', 'master')),
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  active_title TEXT NOT NULL DEFAULT 'Apprentice',
  weekly_xp INT NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, week_key),
  CHECK (is_bot OR user_id IS NOT NULL)
);

CREATE INDEX weekly_leaderboard_rank_idx
  ON public.weekly_leaderboard (week_key, tier, cohort_id, weekly_xp DESC, updated_at ASC);

ALTER TABLE public.weekly_leaderboard ENABLE ROW LEVEL SECURITY;
CREATE POLICY "weekly_leaderboard_select_all" ON public.weekly_leaderboard FOR SELECT USING (true);
```

### 5.3. Các Bảng Tiến độ Học tập, Nhiệm vụ Ngày, Sổ tay Lỗi sai & Kho Vật phẩm

```sql
-- 7. Tiến độ theo từng khóa học (Chính chủ đọc/ghi)
CREATE TABLE public.user_course_progress (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  current_lesson_id TEXT,
  completed_lessons JSONB NOT NULL DEFAULT '[]'::jsonb,
  step_progress JSONB NOT NULL DEFAULT '{}'::jsonb,       -- { [lessonId]: stepId }
  completed_steps JSONB NOT NULL DEFAULT '{}'::jsonb,     -- { [lessonId]: [stepId, ...] }
  completed_exercises JSONB NOT NULL DEFAULT '[]'::jsonb, -- [challengeId, ...]
  quiz_scores JSONB NOT NULL DEFAULT '{}'::jsonb,         -- { [lessonId]: { bestScore, total, updatedAt } }
  notes JSONB NOT NULL DEFAULT '{}'::jsonb,               -- { [lessonId]: { text, updatedAt } }
  bookmarks JSONB NOT NULL DEFAULT '[]'::jsonb,           -- [{ lessonId, stepId, label, createdAt }]
  saved_code JSONB NOT NULL DEFAULT '{}'::jsonb,          -- { [contextKey]: { code, updatedAt } }
  capstone_milestones JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);
ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progress_own_all" ON public.user_course_progress FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 8. Sổ tay lỗi sai Spaced Repetition (Đáp án lưu theo canonical option ID kiểu TEXT)
CREATE TABLE public.user_mistakes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_snapshot JSONB NOT NULL, -- { question, options, explanation }
  correct_option_id TEXT NOT NULL,
  last_wrong_option_id TEXT,
  stage INT NOT NULL DEFAULT 1 CHECK (stage BETWEEN 1 AND 5),
  fail_count INT NOT NULL DEFAULT 1 CHECK (fail_count >= 1),
  next_review_date DATE NOT NULL,
  mastered BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id, question_id)
);
CREATE INDEX user_mistakes_due_idx ON public.user_mistakes (user_id, mastered, next_review_date);
ALTER TABLE public.user_mistakes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "mistakes_own_all" ON public.user_mistakes FOR ALL
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 9. Nhiệm vụ hằng ngày & Vật phẩm/Huy hiệu (Client SELECT-only, chỉ RPC cập nhật!)
CREATE TABLE public.daily_quests (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quest_date DATE NOT NULL,
  steps_done INT NOT NULL DEFAULT 0,
  challenges_done INT NOT NULL DEFAULT 0,
  quizzes_done INT NOT NULL DEFAULT 0,
  chest_claimed BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (user_id, quest_date)
);
ALTER TABLE public.daily_quests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "daily_quests_select_own" ON public.daily_quests FOR SELECT USING (auth.uid() = user_id);

CREATE TABLE public.user_inventory (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  item_code TEXT NOT NULL, -- vd: 'title_js_ninja', 'title_ba_architect'
  purchased_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_code)
);
ALTER TABLE public.user_inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY "inventory_select_own" ON public.user_inventory FOR SELECT USING (auth.uid() = user_id);

CREATE TABLE public.user_achievements (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_code TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_code)
);
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "achievements_select_all" ON public.user_achievements FOR SELECT USING (true);
```

### 5.4. Đặc tả 5 Hàm RPC Server-Authoritative (`SECURITY DEFINER`)

Tất cả hàm RPC đều khai báo:
- `LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp`
- `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION ... TO authenticated;`
- Mọi tính toán ngày/tuần đều lấy theo múi giờ cố định của server: `v_today := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;` và `v_week := to_char(v_today, 'IYYY-"W"IW');`.

1. **`award_learning_event(p_event_type TEXT, p_course_id TEXT, p_ref_id TEXT)`**:
   - Kiểm tra `auth.uid()` hợp lệ và rate-limit `<= 60` dòng/phút trong `xp_events` (nếu vượt: ghi `reward_anomalies` + `RAISE EXCEPTION`).
   - Tra bảng hằng số thưởng ngay phía server (client **không** truyền số XP):
     - `step_read`: `+5 XP, +1 Credit`
     - `lesson_complete`: `+25 XP, +5 Credits`
     - `challenge_pass`: `+40 XP, +10 Credits`
     - `quiz_pass`: `+30 XP, +8 Credits`
     - `mistake_review`: `+15 XP, +3 Credits` (với `p_ref_id = question_id || ':' || v_today` để ôn tập các ngày khác nhau vẫn được thưởng hợp lệ, nhưng trong cùng 1 ngày không farm lặp được)
   - `INSERT INTO public.xp_events ... ON CONFLICT (user_id, event_type, ref_id) DO NOTHING RETURNING id`. Nếu không có dòng mới (đã nhận thưởng rồi) → trả về chỉ số hiện tại ngay lập tức (idempotent 100%).
   - Cập nhật **Streak** trong `user_stats`:
     - Nếu `last_active_date = v_today`: giữ nguyên.
     - Nếu `last_active_date = v_today - 1`: `current_streak + 1`.
     - Nếu `last_active_date = v_today - 2` và `streak_freezes > 0`: trừ `1 streak_freeze`, giữ chuỗi và cộng `+ 1`!
     - Ngược lại: `current_streak := 1`.
   - Cộng `xp`, `credits`, tính lại `level := floor(sqrt(new_xp / 100.0))::int + 1`, tăng tiến độ `daily_quests` của `v_today`, gọi `ensure_week_rollover(v_week)` và cộng `weekly_xp` vào `weekly_leaderboard`, đồng thời tự động mở khóa huy hiệu cột mốc (`first_step`, `streak_7`, `polyglot_2_courses`...) vào `user_achievements`.

2. **`claim_daily_chest()`**:
   - Kiểm tra dòng `daily_quests` tại `(auth.uid(), v_today)` có `chest_claimed = false` và đạt đủ 3 mục tiêu (`steps_done >= 3 AND (challenges_done >= 1 OR quizzes_done >= 1)` — linh hoạt cho khóa `BAPM_Knowledge` không có coding challenge, yêu cầu `steps_done >= 3 AND quizzes_done >= 1`!).
   - Đánh dấu `chest_claimed = true`, ghi `xp_events` (`event_type = 'daily_chest'`, `ref_id = v_today::text`, `+60 XP, +25 Credits`), cộng vào `user_stats` & `weekly_leaderboard`.

3. **`purchase_shop_item(p_item_code TEXT)`**:
   - Danh mục giá cố định ở server: `streak_freeze` (`40 Credits`, kiểm tra `streak_freezes < 2`), các danh hiệu `title_js_ninja` (`100 Credits`), `title_ba_architect` (`100 Credits`), `title_polyglot` (`150 Credits`), `title_bug_hunter` (`120 Credits`).
   - Khóa dòng `SELECT ... FROM user_stats WHERE user_id = auth.uid() FOR UPDATE`, trừ `credits` nguyên tử và ghi `user_inventory` (hoặc tăng `streak_freezes`).

4. **`submit_quiz_attempt(p_course_id TEXT, p_lesson_id TEXT, p_correct INT, p_total INT, p_mistakes JSONB)`**:
   - Cập nhật/upsert các câu sai vào `user_mistakes` (`stage = 1, next_review_date = v_today + 1, mastered = false`).
   - Nếu `p_total > 0` và `(p_correct::numeric / p_total) >= 0.8`, tự gọi nội bộ `award_learning_event('quiz_pass', p_course_id, p_course_id || ':' || p_lesson_id)`.

5. **`ensure_week_rollover(p_current_week TEXT)`** *(Lazy Idempotent Rollover — không phụ thuộc `pg_cron`)*:
   - Dùng `pg_advisory_xact_lock(hashtext('league_rollover'))`.
   - Tạo dòng `p_current_week` trong `league_weeks` nếu chưa có (`ON CONFLICT DO NOTHING`) và seed 15 bot `[Pacer]` cho mỗi tier với mức điểm mục tiêu hợp lý.
   - Tìm mọi tuần trước đó (`week_key < p_current_week AND settled = false`): xếp hạng `ROW_NUMBER() OVER (PARTITION BY tier, cohort_id ORDER BY weekly_xp DESC, updated_at ASC)`, thăng hạng **Top 10** (tối đa lên `master`), giáng hạng **Bottom 5** (hoặc `weekly_xp = 0`, tối thiểu `bronze`), trao huy hiệu `weekly_top3_<week_key>` cho Top 3 người thật, rồi đánh dấu `settled = true`.

---

## 6. Đồng bộ Cloud, Quy tắc Merge & Cutover từ Bản Cũ

### 6.1. Chu trình Khởi tạo & Cách ly Tài khoản trên Máy Dùng Chung (`P1-2`)
- **Tách namespace `localStorage`**:
  - Chưa đăng nhập: đọc/ghi tại `devHub_guest_v2`.
  - Đã đăng nhập tài khoản `<uid>`: đọc/ghi bản đệm tại `devHub_user_<uid>_v2`.
  - Khi bấm **Đăng xuất (Logout)**: xóa sạch `devHub_user_<uid>_v2` khỏi bộ nhớ và chuyển state về `devHub_guest_v2` (ngăn hoàn toàn việc người đăng nhập sau nhìn thấy hoặc gộp nhầm bài học của người trước).
- **Thứ tự Hydrate khi mở App**:
  1. Khởi tạo `supabase.auth.getSession()`.
  2. Nếu **Guest**: nạp `devHub_guest_v2`.
  3. Nếu **Authenticated**: tải song song `profiles`, `user_stats`, `user_course_progress`, `daily_quests` từ Supabase làm nguồn chuẩn (Cloud wins baseline).
  4. Kiểm tra nếu `devHub_guest_v2` có dữ liệu học tập mới (`hasUnmergedProgress === true`): bật `GuestMergeConfirmModal` hỏi rõ *"Bạn có muốn gộp tiến độ học thử trên trình duyệt này vào tài khoản `<tên>` không? [Gộp tiến độ] [Bỏ qua & Xóa bản nháp Guest]"*.

### 6.2. Ma trận Quy tắc Hợp nhất (Merge Matrix)
| Trường dữ liệu | Quy tắc Merge (Guest → Cloud hoặc Đa thiết bị) |
| :--- | :--- |
| `completed_lessons` | **Union** (hợp tập hợp các `lessonId` duy nhất). |
| `completed_steps[lessonId]` | **Union** mảng các `stepId` ổn định. |
| `completed_exercises` | **Union** mảng các `challengeId`. |
| `quiz_scores[lessonId]` | Lấy **`Math.max(local.bestScore, cloud.bestScore)`**. |
| `notes[lessonId]` | **Last-Write-Wins theo từng bài** dựa trên `note.updatedAt` (ISO timestamp). |
| `saved_code[contextKey]` | **Last-Write-Wins theo từng bài/bước** dựa trên `entry.updatedAt`. |
| `bookmarks` | **Union** theo khóa tổ hợp `lessonId + stepId`. |
| `capstone_milestones` | Logical **OR** cho từng khóa milestone (`true` thắng `false`). |
| `xp`, `credits`, `level`, `streak` | **KHÔNG bao giờ cộng hay ghi đè từ client**. Khi xác nhận gộp Guest → Cloud, client gửi danh sách các bài/challenge Guest vừa hoàn thành qua RPC `award_learning_event` (tối đa 50 mục/lần) để server ghi sổ cái `xp_events` và tự tính số dư chuẩn xác. |

### 6.3. Kế hoạch Cutover GitHub Pages → Vercel & Cầu nối Dữ liệu Cũ (`P0-4`)
- **Nền tảng chính thức**: **Vercel** (cấu hình qua `vercel.json` ở root: `buildCommand: "cd client && npm install && npm run build"`, `outputDirectory: "client/dist"`, SPA rewrite `/(.*) -> /index.html`).
- **Xử lý GitHub Actions cũ**: Xóa workflow `.github/workflows/deploy.yml` cũ (đang upload cả root thô) để không deploy hỏng; thay bằng `.github/workflows/ci.yml` kiểm tra chất lượng code tự động. Cập nhật link chính thức trong phần About & `README.md` của repo GitHub trỏ về domain Vercel.
- **Cầu nối Import từ bản cũ (`jsLearningHub_v1`)**:
  - Bộ chuyển đổi `importLegacyBackup(json)` trong `NotesBookmarksBackupModal.jsx` tự nhận diện cả **file JSON xuất từ bản cũ (`version: 1`, dùng số `day: 1..30`)** lẫn **file backup mới (`version: 2`)**: tự ánh xạ `completedDays: [1, 5]` → `courses['js-30-days'].completedLessons: ['day-01', 'day-05']`, giữ nguyên toàn bộ `notes`, `quizScores`, `savedCode` và `completedExercises`!

---

## 7. Đặc tả Vận hành Gamification, Spaced Repetition & UI/UX

### 7.1. Công thức Cấp độ (Level Curve) & Cửa hàng Credits (`P1-3`)
- **Công thức Level**: $\text{Level} = \lfloor \sqrt{\text{XP} / 100} \rfloor + 1$.
  - Ngưỡng XP cần đạt cho cấp $L$: $\text{XP}_{\min}(L) = 100 \times (L - 1)^2$ (Level 1: `0 XP`, Level 2: `100 XP`, Level 3: `400 XP`, Level 4: `900 XP`, Level 5: `1.600 XP`, Level 10: `8.100 XP`). Dễ lên cấp ở giai đoạn đầu để tạo hưng phấn, tăng dần độ thử thách về sau.
- **Sink tiêu thụ Credits**:
  - **Streak Freeze** (`40 Credits` / cái, tích trữ tối đa `2` cái — tiêu hao liên tục khi bận việc nghỉ học 1 ngày, giải quyết bài toán lạm phát Credits).
  - **Danh hiệu Hồ sơ (Titles)**: `JS Ninja` (100), `BA Strategist` (100), `Bug Hunter` (120), `Polyglot Explorer` (150), `System Thinker` (200).

### 7.2. Quy tắc Giải đấu Tuần (Weekly Leagues)
- **5 Hạng**: `Bronze` → `Silver` → `Gold` → `Diamond` → `Master`.
- **Cohort & Minh bạch Bot**: Mỗi cohort tối đa **30 thành viên**. Các tài khoản máy tạo nhịp độ đều mang cờ `is_bot = true` và hiển thị huy hiệu nhỏ **`Pacer`** trên giao diện để minh bạch tuyệt đối với người học.
- **Thăng/Giáng hạng & Tie-breaker**: Xếp theo `weekly_xp DESC`, nếu bằng điểm thì người đạt mức điểm đó **sớm hơn** (`updated_at ASC`) xếp trên. Chốt cuối tuần: hạng `1–10` thăng 1 bậc, hạng `26–30` (hoặc `0 XP`) lùi 1 bậc.
- **Cập nhật bảng xếp hạng**: Fetch khi mở trang `/leaderboard` + nút Refresh thủ công + tự làm mới ngay sau khi user vừa nhận XP (không tốn kết nối WebSocket Realtime liên tục trên gói Free).

### 7.3. Sổ tay Lỗi sai — Spaced Repetition (`MistakesPage`)
- Khi nộp Quiz có câu sai → lưu vào `user_mistakes` với `stage = 1`, `next_review_date = today + 1 day`.
- Khi ôn tập tại `/review` (chỉ hiện các câu có `mastered = false AND next_review_date <= today`):
  - **Trả lời đúng**: Tăng `stage + 1`:
    - `Stage 1 → 2`: hẹn `+3 ngày`
    - `Stage 2 → 3`: hẹn `+7 ngày`
    - `Stage 3 → 4`: hẹn `+14 ngày`
    - `Stage 4 → 5`: đánh dấu `mastered = true` (hoàn thành!).
  - **Trả lời sai**: Tăng `fail_count + 1`, đưa `stage` quay về `1` và hẹn ôn lại vào ngày mai (`today + 1 day`).

### 7.4. Nguồn dữ liệu Activity Heatmap
- Truy vấn trực tiếp `SELECT event_date, SUM(xp_delta) AS xp, COUNT(*) AS actions FROM public.xp_events WHERE user_id = auth.uid() AND event_date >= current_date - 364 GROUP BY event_date` (ở Guest Mode thì tổng hợp từ lịch sử hoạt động local). Hiển thị lưới 52 tuần kiểu GitHub trên `HubHomePage` và `ShopProfilePage`.

### 7.5. UI/UX, Responsive, Accessibility & Đa ngôn ngữ (`P1-7`)
- **Responsive Split-Screen**:
  - `> 1024px` (Desktop): Sidebar (có thể thu gọn bằng 1 nút) + Khung bài học bên trái + Live Playground có thanh kéo thay đổi độ rộng bên phải.
  - `<= 1024px` (Tablet/Mobile): Tự chuyển về **1 cột đọc tập trung**; Live Playground chuyển thành **Slide-over / Bottom Drawer** bật bằng nút nổi `Playground`.
- **Accessibility**: Tương phản màu chuẩn WCAG AA (≥ 4.5:1 cho cả Dark Zinc và Light Slate), giữ vòng `:focus-visible` rõ nét, tôn trọng `prefers-reduced-motion`, điều hướng bước bằng phím `Alt + ←/→` và chạy code bằng `Ctrl + Enter`.
- **Ngôn ngữ & Bản quyền**:
  - **Giao diện khung ứng dụng (App Chrome)**: Thống nhất **Tiếng Việt** rõ ràng (hoặc chuyển nhanh `VI/EN`).
  - **Ngôn ngữ bài học**: Giữ nguyên theo đặc thù từng khóa (`js-30-days`: tiếng Anh gốc; `bapm-knowledge`: nút bật/tắt **EN | VI | Song ngữ** ngay trên thanh Step Bar!).
  - **Attribution**: Cuối mỗi bài học tự động render `AttributionFooter` từ trường `attribution` trong `registry.json` (tôn trọng giấy phép MIT của tác giả gốc).

---

## 8. Lộ trình Triển khai Từng Bước (Incremental & Deployable Slices)

### Phase 0 — Chuẩn hóa Dữ liệu, Dọn Media & Khóa Thiết kế Bảo mật
1. Xóa 2 file video không dùng (`dom_min_project_solar_system_day_4.1.mp4` & `.mkv`, giảm 31.6 MB).
2. Khởi tạo khung `client/` (Vite 6 + React 19) và `vercel.json` ở root; thay `.github/workflows/deploy.yml` bằng `.github/workflows/ci.yml`.
3. Viết `scripts/migrate-js-course.mjs` chuyển toàn bộ 30 bài `.md`, ảnh, data, 35 challenges, 10 DOM templates và 90 câu quiz (đổi sang `options[].id` + `correctOptionId`) vào `client/public/courses/js-30-days/`.
4. Tạo thêm 1 **khóa mẫu kiểm chứng (`courses/_smoke-test/`)** có `runnerType: "none"` + viết `scripts/validate-content.mjs` để chứng minh cơ chế thêm khóa không cần sửa code lõi hoạt động trên cả `vite dev` lẫn `vite build`.
5. Viết đủ 3 file SQL migrations trong `supabase/migrations/` (`0001`..`0003`) và bộ kiểm thử `scripts/test-rls.sql`.

### Phase 1 — Xây dựng Core Multi-Course App trên React (Chia 4 lát cắt nhỏ)
- **Phase 1a (App Shell + Hub Home + Multi-Format Step Reader)**:
  - Dựng `AppShell`, `HubHomePage`, `Sidebar` (có **Course Switcher**), `Topbar`, `NotFoundPage`, `ErrorBoundary`.
  - Hoàn thiện `contentEngine.js` (hỗ trợ cả `markdown` & `structured-json`, `stepId` ổn định, `courseAssetUrl`, Accordion `H4`, `Step Mode ↔ Full Page`, `AttributionFooter`).
- **Phase 1b (Quick Quiz Canonical + Notes, Bookmarks & Legacy Import Bridge)**:
  - Dựng `QuizView` chấm theo `correctOptionId`, `NotesBookmarksBackupModal` hỗ trợ ghi chú có `updatedAt`, bookmark theo `stepId`, và **Import được ngay file backup JSON từ bản Vanilla JS cũ (`jsLearningHub_v1`)**.
- **Phase 1c (Web Worker Sandbox + 35 Auto-Graded Challenges)**:
  - Port `sandboxRunner.js` & `testRunner.js`, dựng `SandboxDrawer` đồng bộ code theo `stepId`/`challengeId`, `AutoGradePanel` (Hints mở dần, Show Solution, checklist Pass/Fail) và `BookTaskPanel`.
- **Phase 1d (DOM Live Studio + Capstone Tracker + Dọn file Vanilla cũ)**:
  - Dựng `DomLiveStudio` 3 tab (`HTML | CSS | JS` + `iframe` preview nạp `countries_data.js` qua `courseAssetUrl`) và `CapstoneTracker`.
  - Sau khi kiểm tra đạt 100% tính năng của bản cũ, xóa các file Vanilla JS cũ ở root (`src/`, `styles/`, `vendor/`, `content/` cũ) để repo sạch tuyệt đối.

### Phase 2 — Supabase Auth, Sổ cái `xp_events` & Đồng bộ Đa Thiết Bị
- Tích hợp `supabase.js` (chạy mượt ở Guest Mode khi chưa có `.env`), `useAuthStore.js`, `AuthModal.jsx` (Google OAuth + Email/Password).
- Triển khai `syncService.js` theo đúng thứ tự Hydrate, tách namespace `devHub_guest_v2` / `devHub_user_<uid>_v2`, xóa cache khi logout, và hộp thoại xác nhận `GuestMergeConfirmModal` áp dụng đúng Ma trận Merge §6.2.

### Phase 3 — Gamification: XP/Level, Daily Quests, Cửa hàng & Weekly Leagues
- Kết nối toàn bộ sự kiện học tập với RPC `award_learning_event`, `claim_daily_chest`, `purchase_shop_item`.
- Dựng `XpLevelPill`, `DailyQuestsPopover`, `ChestRewardModal` (Confetti), `LeaderboardPage` (5 hạng giải đấu, nhãn `Pacer`, lazy rollover tuần mới) và `ShopProfilePage` (mua **Streak Freeze**, mở khóa Danh hiệu, kệ trưng bày Huy hiệu & Cúp tuần).

### Phase 4 — Sổ tay Lỗi sai (Spaced Repetition) & Analytics Dashboard
- Kết nối `submit_quiz_attempt` tự đẩy câu sai vào `user_mistakes` (cả Local Guest lẫn Cloud).
- Dựng `MistakesPage` (`/review`) ôn tập theo chu kỳ `1d → 3d → 7d → 14d → Mastered`.
- Dựng **Activity Heatmap 365 ngày** và biểu đồ tiến độ đa khóa học (`Recharts`) trên `HubHomePage` & `ShopProfilePage`.

### Phase 5 — Mở rộng Hệ sinh thái Khóa học
- **Phase 5a (Tích hợp `3.BAPM_Knowledge`)**: Viết và chạy `scripts/etl-bapm.mjs` chuyển 52 units / 191 lessons / 984 questions / glossary sang `client/public/courses/bapm-knowledge/`, tích hợp `MermaidBlock` + nút chuyển đổi **EN / VI / Song ngữ**, bật `"status": "published"`.
- **Phase 5b (Python & Go)**: Thêm `pyodideRunner.js` (Pyodide WASM) cho khóa `python-basics` và chế độ `go-external` kèm bộ bài nền tảng cho `golang-basics`.

---

## 9. Kế hoạch Kiểm thử, Bảo mật & Checklist Nghiệm thu (Definition of Done)

### 9.1. Chiến lược Kiểm thử Đa tầng (`P1-5`)
1. **Static & Content Gate (`npm run validate:content` + `oxlint`)**: Chạy trên mọi lần push trong GitHub Actions; chặn ngay nếu thiếu ảnh, sai JSON schema, trùng `stepId`/`questionId`, hoặc sai `correctOptionId`.
2. **Unit & Engine Tests (`Vitest` + `happy-dom`)**:
   - Kiểm thử `contentEngine` với cả bài Markdown có `"Day N"`, bài Markdown không có `"Day N"`, và bài `structured-json` song ngữ của BAPM; xác nhận `stepId` không bị đổi khi thêm mục mới ở cuối bài.
   - Kiểm thử `mergeRules.test.js`: Union bài hoàn thành, Max điểm Quiz, LWW theo `updatedAt` cho Notes/Code, cách ly hoàn toàn khi Logout/Login tài khoản khác, và Import file backup `jsLearningHub_v1`.
   - Kiểm thử tự động toàn bộ **35 thử thách JS** vượt qua đủ **79 test cases**.
3. **Database & Security Attack Tests (`scripts/test-rls.sql`)**:
   - Giả lập JWT của `authenticated` user thử thực hiện 5 đòn tấn công:
     1. `UPDATE public.user_stats SET xp = 999999` → **Phải bị RLS chặn (0 rows / permission denied)**.
     2. `INSERT INTO public.weekly_leaderboard ...` → **Phải bị RLS chặn**.
     3. `INSERT INTO public.user_achievements ...` → **Phải bị RLS chặn**.
     4. Gọi `award_learning_event('lesson_complete', 'js-30-days', 'day-01')` 2 lần liên tiếp → **Lần 2 không tăng thêm XP/Credits**.
     5. Gọi `SELECT email FROM public.profiles` → **Cột `email` không tồn tại trên bảng public**.

### 9.2. Vận hành & Runbook (`P1-6`)
- File `client/.env.example` ghi rõ các biến `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`; khi để trống ứng dụng tự chạy ở Guest Mode có thông báo rõ ràng.
- `README.md` hướng dẫn đầy đủ: chạy local 1 lệnh, nạp SQL migrations theo thứ tự `0001 → 0003`, cấu hình Google OAuth Redirect URL cho domain Vercel, và mẹo giữ Supabase Free Tier không bị pause (hoặc cách khôi phục 1 click).

### 9.3. Checklist Definition of Done Tổng thể
- [ ] `client/public/courses/` phục vụ chuẩn ở cả `npm run dev` và `npm run build`; thêm khóa dummy không cần chạm vào `client/src/`.
- [ ] Đã xóa 31.6 MB video thừa; ảnh có `loading="lazy"`; gói JS khởi tạo `< 180 KB gzip`.
- [ ] `stepId` định danh theo slug ổn định; đáp án Quiz lưu theo `correctOptionId` nhất quán từ JSON tới bảng `user_mistakes`.
- [ ] Import thành công file JSON backup xuất từ bản `jsLearningHub_v1` cũ mà không mất tiến độ, ghi chú hay code nháp.
- [ ] `user_stats`, `xp_events`, `weekly_leaderboard (entry_id, week_key)`, `daily_quests`, `user_achievements` vượt qua toàn bộ bài test tấn công trong `scripts/test-rls.sql`.
- [ ] Đăng xuất tài khoản A, đăng nhập tài khoản B trên cùng trình duyệt không làm lộ hay gộp nhầm dữ liệu của A.
- [ ] Pipeline `scripts/etl-bapm.mjs` sinh lặp lại được khóa `bapm-knowledge` (xử lý đúng `SHARED_CORE`, song ngữ `EN/VI`, sơ đồ Mermaid) và vượt qua `npm run validate:content`.
