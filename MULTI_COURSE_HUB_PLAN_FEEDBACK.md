# Feedback Review — `MULTI_COURSE_HUB_PLAN.md`

- **Ngày review:** 2026-12-12
- **Tài liệu được review:** [MULTI_COURSE_HUB_PLAN.md](./MULTI_COURSE_HUB_PLAN.md)
- **Phạm vi:** kiến trúc, data model, bảo mật, tái sử dụng code, content pipeline, lộ trình triển khai
- **Phương pháp:** đọc toàn bộ kế hoạch và đối chiếu với code hiện tại của `10.JS_Learning`, project `2.Education` và `3.BAPM_Knowledge`
- **Lưu ý:** file kế hoạch **không bị sửa**. Đây là file feedback độc lập.

---

## 1. Kết luận điều hành

Bản kế hoạch có **định hướng đúng**, chi tiết hơn mức trung bình và đáng để dùng làm baseline. Tuy nhiên, tài liệu **chưa đủ để code ngay** vì còn vài lỗi thiết kế có thể gây rework lớn ở Phase 2–5.

| Hạng mục | Điểm | Nhận xét ngắn |
|---|---:|---|
| Kiến trúc & lựa chọn stack | 8/10 | Hợp lý, không over-engineer |
| Tái sử dụng code/nội dung | 6/10 | Đúng hướng nhưng một số giả định quá lạc quan |
| Data model & bảo mật | 5/10 | Sai khóa chính leaderboard, thiếu XP ledger, hở profile counters |
| Content pipeline đa khóa học | 5/10 | `courses/` chưa có cơ chế serve; BAPM cần ETL |
| Lộ trình & vận hành | 6/10 | Phase 1 quá lớn; thiếu cutover, E2E, xử lý media |
| **Tổng thể** | **~7/10** | Nên dùng làm baseline, nhưng phải vá P0 trước khi code |

**Kết luận:** giữ kế hoạch, không viết lại từ đầu. Chốt 6 điểm P0 trong tài liệu này trước khi bắt đầu Phase 1.

---

## 2. Những điểm làm tốt

- **Chọn stack hợp lý:** React 19 + Vite 6 + Zustand 5 + Supabase + Vercel phù hợp với SPA sau đăng nhập, không cần SSR.
- **Bám theo `2.Education`:** giảm rủi ro công nghệ và tận dụng được kinh nghiệm thực tế.
- **YAGNI tốt:** không xây admin portal, không bê pet economy/TTS, dùng migrations thay vì một file `schema.sql`.
- **Content-as-data + `registry.json` + `runnerType`:** đúng hướng để mở rộng nhiều khóa học.
- **Ý thức bảo mật:** đã nhận ra lỗi `FOR ALL USING (true)` trên leaderboard và bài học `INT → TEXT` của migration `0004`.
- **Lộ trình có phase, đầu ra và tiêu chí kiểm thử:** Phase 2 có kịch bản kiểm tra đồng bộ đa trình duyệt; Phase 3 có RPC; Phase 4 có spaced repetition.
- **Inventory tài sản gần như chính xác:** đã kiểm tra và xác nhận 30 file lesson, 86 ảnh, 35 challenge auto-grade, 90 câu quiz, 10 DOM template, key `jsLearningHub_v1`.

---

## 3. Đối chiếu với codebase

| Kế hoạch nói | Thực tế | Đánh giá |
|---|---|---|
| 30 lessons, 86 ảnh, 35 challenge, 90 quiz, 10 DOM template | Đúng | Tốt |
| `jsLearningHub_v1` là key localStorage cũ | Đúng, trong [`src/core/storage.js`](./src/core/storage.js) | Tốt |
| `markdownProcessor` tái sử dụng 95%, chỉ cần tham số hóa `courseBasePath` | Chưa đúng. File đang import `LESSONS`, cache theo `lesson.day`, hardcode regex `Day \d+`, `./content/images/`, link `#day-N`, step ID `day${day}`, dùng `window.marked` và `DOMParser` | **Lạc quan quá mức**; thực tế khoảng 60–70% |
| `courses/` tải bằng `fetch` theo nhu cầu | Vite root là `client/`; `courses/` nằm ngoài root nên **không được serve** trong dev và không được copy vào `client/dist` nếu không cấu hình | **Lỗ hổng kiến trúc lớn** |
| BAPM chỉ cần thêm folder + `registry.json` | `3.BAPM_Knowledge/knowledge_base` có 52 unit, 191 lesson, 2.249 step, 984 câu hỏi, nằm trong pipeline JSON/Python; không phải `course.json` + markdown | **Cần ETL**, không phải plug-and-play |
| Migrate `jsLearningHub_v1` khi đăng nhập | Chỉ hoạt động nếu app mới **cùng origin**. Chuyển từ GitHub Pages sang Vercel là đổi origin, dữ liệu cũ sẽ không đọc được | **Cần bridge export/import** |
| 35 challenge test bằng Vitest | `sandboxRunner` dùng Web Worker/Blob; `markdownProcessor` dùng DOM API; Vitest chạy Node thuần sẽ không đủ | Cần browser mode/happy-dom hoặc Playwright |
| Reuse gần như toàn bộ UI assets | `capstoneView.js` hiện có nhưng **không xuất hiện** trong cây component mới; `marked`/`Prism` không có trong dependency list; `styles/` và `vendor/` không có trong tree | Thiếu parity |
| `2.Education` dùng React 19/Vite 6/Zustand 5/Supabase, `vercel.json` đúng pattern | Đã kiểm tra `../2.Education/client/package.json` và `../2.Education/vercel.json`: đúng | Tốt |

---

## 4. P0 — Bắt buộc sửa trước khi code

### P0-1. Schema `weekly_leaderboard` bị sai khóa chính

**Hiện trạng trong kế hoạch:**

```text
id TEXT PK, week_key TEXT, ...
```

**Vấn đề:** với `PRIMARY KEY (id)` và `id` là UUID user hoặc bot, mỗi user chỉ có tối đa một dòng cho mọi tuần. Tuần sau sẽ ghi đè tuần trước, không thể lưu lịch sử và không thể chốt “Top 10 tuần” đúng nghĩa.

**Đề xuất:**

```sql
CREATE TABLE public.weekly_leaderboard (
  entry_id TEXT NOT NULL,          -- user UUID hoặc bot id
  week_key TEXT NOT NULL,          -- ví dụ '2026-W50'
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  tier TEXT NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  weekly_xp INT NOT NULL DEFAULT 0,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (entry_id, week_key),
  CHECK (weekly_xp >= 0),
  CHECK (is_bot OR user_id IS NOT NULL)
);

CREATE INDEX weekly_leaderboard_rank_idx
  ON public.weekly_leaderboard (week_key, tier, weekly_xp DESC);
```

Bổ sung job rollover tuần (pg_cron hoặc Vercel Cron) để:

- Chốt top 10, thăng/giáng hạng.
- Ghi cúp vào `user_achievements`.
- Tạo bảng tuần mới và seed bot.
- Cập nhật `profiles.league_tier`.

**Acceptance:** không thể có 2 dòng cùng `(entry_id, week_key)`; query top N theo tuần/tier dùng index; rollover chạy idempotent.

---

### P0-2. “RPC SECURITY DEFINER chống gian lận” chưa đủ

**Vấn đề:** kế hoạch bảo vệ `weekly_leaderboard` nhưng lại đặt `xp`, `credits`, `level`, `league_tier`, `current_streak` trong `profiles`. Nếu RLS cho user UPDATE profile để đổi tên/avatar, họ có thể gọi trực tiếp:

```js
.from('profiles').update({ xp: 999999, credits: 999999 })
```

…và bỏ qua toàn bộ RPC.

Ngoài ra, `award_xp_and_sync()` chỉ kiểm tra `auth.uid()` và rate limit; client vẫn có thể gửi event giả với `ref_id` tùy ý để farm XP.

**Đề xuất:**

1. **Thêm `xp_events`** để chống ghi trùng và làm ledger:

```sql
CREATE TABLE public.xp_events (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  course_id TEXT,
  ref_id TEXT NOT NULL,
  xp INT NOT NULL,
  credits INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_type, ref_id)
);
```

2. **Client chỉ gửi loại event + `ref_id`**, không gửi XP/credits:

```sql
award_xp(p_event_type TEXT, p_course_id TEXT, p_ref_id TEXT)
RETURNS TABLE (xp INT, credits INT, level INT)
```

Server tra bảng `reward_configs` để quyết định XP/credits, insert event với `ON CONFLICT DO NOTHING`, rồi cập nhật counters.

3. **Bảo vệ cột trong `profiles`:**

- Trigger chặn thay đổi trực tiếp `xp`, `credits`, `level`, `league_tier`, `current_streak`, `longest_streak`, `last_active_date`.
- Hoặc tách các cột này sang bảng `user_stats` chỉ RPC `SECURITY DEFINER` mới ghi được.

4. **Tính ngày giờ ở server:**

- `quest_date`, `week_key`, `last_active_date`, `next_review_date` không nhận từ client.
- Dùng `now()` với timezone cố định (ví dụ `Asia/Ho_Chi_Minh`) và document rõ.

5. **Bổ sung RPC còn thiếu:**

- `claim_daily_chest()`: kiểm tra đủ 3 quest + `quest_date = current_date` server-side.
- `purchase_title(title_code)`: kiểm tra credits, trừ nguyên tử, ghi `owned_titles`.
- `unlock_achievement(badge_code)`: chỉ server evaluate criteria.

6. **Bảo vệ quyền hàm:**

- `SECURITY DEFINER` phải có `SET search_path = public, pg_temp`.
- Revoke execute khỏi `public`/`anon`, chỉ grant cho `authenticated` khi phù hợp.
- `user_achievements` không cho INSERT trực tiếp từ client.
- `profiles.email` không được public select; leaderboard dùng cột denormalized hoặc public view.

**Bài học từ `2.Education`:** project này đã gặp đúng lỗi trên và có migration [`0020_gioi_han_phan_thuong.sql`](../2.Education/supabase/migrations/0020_gioi_han_phan_thuong.sql) xử lý tương tự. Kế hoạch chỉ nhắc migration `0004` và leaderboard, **bỏ sót bài học `0020`**.

**Acceptance:** gọi trực tiếp `UPDATE profiles SET xp = 999999` bị chặn; gọi `award_xp` lặp lại cùng `ref_id` không tăng XP lần hai; đổi ngày client không farm được chest/streak.

---

### P0-3. `courses/` nằm ngoài `client/` sẽ không chạy

**Vấn đề:** Vite dev server chỉ serve file trong root `client/` và `client/public/`; `client/dist` không tự chứa `../courses/`. Các chỗ đang hardcode đường dẫn sẽ 404:

- `./content/images/` trong [`src/core/markdownProcessor.js`](./src/core/markdownProcessor.js)
- `./content/data/countries_data.js` trong [`src/ui/domPreviewView.js`](./src/ui/domPreviewView.js)
- `mdPath` trong `src/config/lessons.js`

**Cần chốt một trong các phương án:**

1. Chuyển `courses/` vào `client/public/courses/` — đơn giản nhất, nhưng đổi cấu trúc monorepo.
2. Giữ `courses/` ở root, dùng `vite-plugin-static-copy` để copy sang `dist/courses/`, đồng thời thêm dev middleware hoặc `server.fs.allow`.
3. Dùng `import.meta.glob` cho exercise JS + copy markdown/images; nhưng cách này làm mất tính “thêm folder là xong” nếu không có build step.

**Bắt buộc:**

- Có hàm `courseAssetUrl(courseId, path)`.
- Sửa toàn bộ chỗ hardcode path.
- Chứng minh bằng một **dummy course** ngay Phase 1: thêm folder + khai báo `registry.json`, không sửa code lõi, và course hiển thị/chạy được trên cả `npm run dev` lẫn `npm run build`.

**Acceptance:** `fetch('/courses/<id>/course.json')` trả 200 trong dev và production; ảnh/markdown/exercise của course load đúng.

---

### P0-4. Migration localStorage và cutover GitHub Pages chưa được xử lý

**Vấn đề:** repo đang deploy bằng GitHub Pages qua [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml). Kế hoạch chuyển sang Vercel nhưng chưa nói:

- Origin đổi từ `ryntatuan.github.io/Dev_Learning` sang domain Vercel → **localStorage cũ không truy cập được**. Cần export JSON từ app cũ rồi import vào app mới, hoặc deploy app mới trên cùng origin/path trước.
- Workflow GitHub Pages hiện tại upload toàn bộ repo; sau khi restructure nó sẽ deploy source thay vì `client/dist` và hỏng. Phải disable hoặc sửa workflow.
- Supabase OAuth redirect URLs, `.nojekyll`, README, link cũ, và `base` của Vite (nếu giữ GitHub Pages) đều cần cập nhật.

**Đề xuất:**

- Ưu tiên bridge export/import: app cũ đã có export JSON; thêm nút “Import backup” rõ ràng trong app mới.
- Nếu muốn migrate tự động, giữ app mới ở cùng origin/path với app cũ ít nhất một thời gian.
- Quyết định rõ **một** nền tảng deploy chính; nếu giữ cả hai, cấu hình `base` và workflow riêng.
- Thêm kịch bản test: mở app cũ → export → mở app mới → import → kiểm tra tiến độ, notes, bookmarks, quiz scores, streak.

**Acceptance:** không mất dữ liệu khi chuyển domain; URL cũ có redirect hoặc thông báo chuyển đổi.

---

### P0-5. Engine chưa thực sự đa khóa học

**Vấn đề:** [`src/core/markdownProcessor.js`](./src/core/markdownProcessor.js) hiện gắn chặt với khóa JS:

- Cache theo `lesson.day` → trùng ngày giữa các khóa.
- Regex `Day \d+`, `Exercises?`, step ID `day${lesson.day}`.
- Ảnh hardcode `./content/images/`.
- Link nội bộ rewrite thành `#day-N`.
- Dùng `window.marked` và `DOMParser`.

Với BAPM không có “Day N”, processor sẽ không tách đúng.

**Đề xuất refactor:**

- Processor nhận `contentConventions`, `renderer`, `idPrefix`, `imageBase`, `internalLinkResolver`.
- Cache key là `courseId:lessonId`.
- Dùng **lessonId dạng string** thay vì số ngày.
- Step ID phải ổn định (hash nội dung hoặc ID khai báo trong content), không dùng `stepIndex`, nếu không sửa nội dung sẽ làm hỏng tiến độ cloud.
- Tách `marked`/`Prism` thành dependency hoặc module import; bỏ phụ thuộc `window.marked`.
- Bổ sung `CapstoneTracker` vào cây component hoặc nói rõ descope; DB đã có `capstone_milestones`.
- Thêm `styles/` và `vendor/` (nếu còn dùng) vào cấu trúc monorepo.

**Acceptance:** cùng một processor xử lý được JS lesson dạng “Day” và BAPM lesson không có “Day”; step ID không đổi khi thêm/xóa một heading khác.

---

### P0-6. BAPM cần một phase ETL riêng

**Vấn đề:** `../3.BAPM_Knowledge/knowledge_base` có `curriculum_index.json` với **191 lesson, 2.249 step, 984 câu hỏi**, dữ liệu canonical JSON + pipeline Python. Đây không phải nội dung markdown sẵn để copy vào `courses/`.

**Đề xuất:**

- Tách **Phase 5a: BAPM content pipeline** và **5b: Python/Go**.
- Viết script convert canonical JSON → `course.json` + lesson/step + quiz JSON.
- Mapping schema: step, question, diagram, glossary.
- QA nội dung và kiểm tra ID.
- Quyết định đưa toàn bộ 984 câu hỏi hay chỉ một phần MVP.
- Giữ attribution/license cho nội dung *30 Days Of JavaScript* khi deploy public.

**Acceptance:** `courses/bapm-knowledge` được generate lặp lại được, có validation và không cần sửa tay hàng trăm file.

---

## 5. P1 — Nên xử lý trong Phase 1–2

### P1-1. Dung lượng nội dung và media

Repo hiện có **~103.6 MB content**, trong đó **59.7 MB GIF** và **31.6 MB video**; git repo ~96.8 MiB. Kế hoạch chỉ cảnh báo bundle JS/Pyodide mà bỏ qua media.

**Đề xuất:**

- Convert GIF → MP4/WebM hoặc WebP; nén PNG.
- `loading="lazy"` cho ảnh, `preload="none"` cho video.
- Cân nhắc Git LFS hoặc CDN cho video.
- Đặt budget hiệu năng cho route học (JS ban đầu, LCP).
- Pin version Pyodide và cache CDN.

**Acceptance:** route học đầu tiên không tải toàn bộ 100 MB media; có báo cáo bundle size trong CI.

---

### P1-2. Sync/offline chưa có quy tắc merge rõ ràng

“Lấy hợp của các bài đã học” là chưa đủ. Cần định nghĩa:

| Dữ liệu | Quy tắc merge |
|---|---|
| `completed_lessons` / `completed_steps` | Union |
| `quiz_scores` | Lấy max theo lesson |
| `notes` | Bản mới nhất theo `updatedAt` của từng note |
| `bookmarks` | Union |
| `saved_code` | Bản mới nhất |
| `mistakes` | Union/ưu tiên bản mới, giữ stage cao nhất |
| XP/credits | **Không merge trực tiếp từ local**; replay qua `xp_events` hoặc tính lại server-side |

**Bổ sung:**

- Guest → Cloud merge có thể gộp nhầm dữ liệu của tài khoản trước trên máy dùng chung. Cần namespace guest theo thiết bị/phiên và hỏi xác nhận trước khi merge.
- Zustand `persist` chỉ lưu dữ liệu offline, **không làm app offline**. Nếu muốn “offline-first” đúng nghĩa, cần PWA/service worker và outbox cho Supabase.
- Định nghĩa thứ tự hydrate: auth bootstrap → đọc cloud → merge local, tránh local ghi đè cloud.
- Có trạng thái sync/retry và xử lý lỗi mạng, không chỉ trường hợp thiếu `.env`.

**Acceptance:** hai thiết bị sửa note/bookmark offline rồi sync không mất dữ liệu ngoài quy tắc đã định nghĩa; logout/login tài khoản khác không thấy dữ liệu người trước.

---

### P1-3. Gamification còn thiếu chi tiết vận hành

- Công thức level/ngưỡng XP chưa định nghĩa; `level INT` nhưng không có bảng threshold.
- League 5 hạng nhưng chưa có cohort size, số người thăng/giáng, tie-breaker, và job chốt tuần.
- Bot chưa nói rõ có label công khai hay không; nên minh bạch để tránh cảm giác “bị lừa”.
- Heatmap chưa chỉ rõ nguồn dữ liệu; `daily_quests` chỉ có khi có hoạt động, nên dùng thêm `xp_events`/`daily_activity`.
- Credits hiện chỉ tiêu cho title/avatar; sau khi mua hết sẽ lạm phát. Cân nhắc thêm sink hoặc chấp nhận.
- Spaced repetition nên có unique `(user_id, course_id, lesson_id, question)` và index `(user_id, next_review_date)`.
- Achievement criteria phải evaluate ở server, không để client tự thưởng.
- Nếu muốn leaderboard realtime, cần Supabase Realtime subscription + RLS; nếu không, dùng polling.

**Acceptance:** có tài liệu quy tắc XP/level/league; mọi thay đổi XP/credits đều đi qua RPC; top N có tie-breaker rõ ràng.

---

### P1-4. Content schema và validation

Chưa có JSON Schema/validator cho `registry.json`, `course.json`, quiz, exercise. Nên thêm `npm run validate-content` trong CI, kiểm tra:

- Lesson/quiz/exercise ID duy nhất và đúng prefix course.
- File markdown/ảnh tồn tại.
- `answerIndex` nằm trong mảng options.
- Test code của exercise hợp lệ.
- Course placeholder có `status: "planned"` để không hiện khóa rỗng.

Cũng cần chốt quy ước quiz: hiện tại là `answerIndex` (số), còn DB `correct_answer TEXT`; nên lưu option ID hoặc text canonical để tránh lệch khi đổi thứ tự đáp án.

**Acceptance:** content sai schema làm CI fail; thêm course thiếu file bị phát hiện trước khi deploy.

---

### P1-5. Kiểm thử và bảo mật

- 35 challenge chạy Web Worker: dùng Vitest browser mode hoặc Playwright, không chỉ Node.
- Thêm E2E cho login → sync → làm quiz → nhận XP → leaderboard.
- Test RLS/RPC bằng Supabase local + pgTAP hoặc script SQL.
- Test tấn công: ghi trực tiếp `profiles.xp`, insert `weekly_leaderboard`, insert `user_achievements`, gọi `award_xp` lặp lại cùng `ref_id`.
- Thêm test cho guest merge và account switching.

**Acceptance:** bộ test bảo mật chứng minh các thao tác ghi trực tiếp bị chặn.

---

### P1-6. Deployment, vận hành và tài liệu

- Quyết định rõ Vercel hay GitHub Pages; nếu cả hai, cấu hình `base` và workflow khác nhau.
- Cập nhật README, `.nojekyll`, workflow, link cũ, Supabase redirect URLs.
- Thêm `.env.example`, hướng dẫn chạy migration, backup/export định kỳ.
- Supabase free tier có thể pause sau thời gian không hoạt động; ghi chú trong runbook.
- Có error boundary cho Supabase/network failure, không chỉ trường hợp thiếu `.env`.

**Acceptance:** clone repo → làm theo README → chạy được guest mode; deploy production có checklist rõ ràng.

---

### P1-7. UI/UX, accessibility và i18n

- Split-screen cần responsive: mobile nên stack hoặc dùng drawer, không giữ 2 cột.
- Keyboard navigation, focus, reduced motion, contrast cho quiz/step reader.
- 404 cho course/lesson không tồn tại.
- Quyết định ngôn ngữ UI (tiếng Việt) và metadata ngôn ngữ nội dung (JS English, BAPM Vietnamese).
- Giữ attribution/license cho nội dung *30 Days Of JavaScript* khi deploy public.

**Acceptance:** kiểm tra keyboard-only và mobile viewport cho các luồng chính.

---

## 6. P2 — Có thể để sau

- Analytics/privacy (nếu muốn đo hành vi học).
- Monitoring/error tracking (Sentry hoặc tương đương).
- Account deletion/export theo yêu cầu riêng tư.
- Custom domain và redirect từ domain cũ.
- Search xuyên khóa học / glossary BAPM.
- Nhiều sink cho Credits (streak freeze, cosmetic frames, boosters).
- Chế độ PWA đầy đủ nếu muốn học offline thực sự.

---

## 7. Lộ trình đề xuất

### Phase 0 — Spike + chốt hợp đồng dữ liệu (1–2 ngày)

- Dummy course + cơ chế serve `courses/`.
- Chốt schema `registry.json`, `course.json`, quiz/exercise.
- Chốt schema Supabase: `weekly_leaderboard` PK, `xp_events`, `reward_configs`, `owned_titles`.
- Viết trigger bảo vệ `profiles` + RPC mẫu.
- Chốt quy tắc merge sync và kế hoạch export/import từ app cũ.

### Phase 1 — Chia nhỏ để có bản chạy sớm

- 1a: App shell + course registry + Step Reader.
- 1b: Quiz + notes/bookmarks.
- 1c: Exercise auto-grade + sandbox.
- 1d: DOM Studio + Capstone + backup/export.
- Mỗi slice deploy được và có parity checklist với app cũ; giữ app cũ live trong lúc chuyển.

### Phase 2 — Auth + sync

- Làm `xp_events` và trigger bảo vệ **trước** khi làm gamification.
- Test merge guest, multi-device, logout/login, offline queue.

### Phase 3 — Gamification

- Làm sau khi có ledger; server là nguồn XP duy nhất.
- Làm level curve, league cohort, rollover job, bot policy.

### Phase 4 — Mistakes + analytics

- Chốt nguồn heatmap (`xp_events`/`daily_activity`), index review.

### Phase 5 — Nội dung mới

- 5a: BAPM ETL + QA (đây là dự án con thực sự).
- 5b: Python/Pyodide, Go external.

---

## 8. Checklist Definition of Done

### Kiến trúc

- [ ] `courses/` serve được trong dev và production.
- [ ] Thêm dummy course không sửa code lõi.
- [ ] `courseAssetUrl` dùng thống nhất; không còn hardcode `./content/`.
- [ ] Lesson/step ID ổn định, không phụ thuộc `stepIndex`.

### Data & bảo mật

- [ ] `weekly_leaderboard` có PK `(entry_id, week_key)` và index xếp hạng.
- [ ] Có rollover job idempotent.
- [ ] Có `xp_events` unique `(user_id, event_type, ref_id)`.
- [ ] Client không gửi XP/credits; server tra `reward_configs`.
- [ ] `profiles.xp/credits/level/league_tier/streak` bị trigger bảo vệ.
- [ ] `claim_daily_chest`, `purchase_title`, achievement unlock chỉ qua RPC.
- [ ] `SECURITY DEFINER` có `search_path`, grant tối thiểu.
- [ ] `profiles.email` không public; RLS có `WITH CHECK`.
- [ ] Ngày giờ (`quest_date`, `week_key`, streak) tính server-side.

### Content

- [ ] Có JSON Schema + `validate-content` trong CI.
- [ ] Quiz answer canonical, không lệch khi đổi thứ tự option.
- [ ] Media được tối ưu; có budget hiệu năng.
- [ ] BAPM có pipeline ETL và QA.
- [ ] Có attribution/license.

### Sync

- [ ] Quy tắc merge từng loại dữ liệu được document.
- [ ] Guest namespace/account switching an toàn.
- [ ] Có outbox/retry hoặc mô tả rõ giới hạn offline.
- [ ] Hydrate order không ghi đè cloud.

### Gamification

- [ ] Level curve và rewards rõ ràng.
- [ ] League cohort/promotion/demotion/tie-break rõ ràng.
- [ ] Bot được label hoặc có chính sách minh bạch.
- [ ] Heatmap có nguồn dữ liệu.
- [ ] Spaced repetition có unique/index và reset rule.

### Testing & deployment

- [ ] Unit test engine (browser mode nếu cần).
- [ ] E2E login/sync/quiz/XP/leaderboard.
- [ ] Test RLS/RPC và tấn công ghi trực tiếp.
- [ ] README, `.env.example`, migration runbook.
- [ ] Quyết định Vercel/GitHub Pages và cập nhật workflow.
- [ ] Bridge export/import từ app cũ.

---

## 9. Phụ lục — Bằng chứng kiểm tra

Các số liệu dưới đây được kiểm tra trực tiếp trong repo ngày 2026-12-12:

- `content/lessons`: **30** file `.md`.
- `content/images`: **86** file, gồm 71 PNG, 13 GIF, 1 MKV, 1 MP4; tổng **~103.6 MB** content; GIF ~59.7 MB, video ~31.6 MB.
- `src/data/quizzes/quizzes.js`: **90** câu hỏi (`question:`).
- `src/data/exercises/day01_08.js` + `day09_20.js`: **35** challenge (`id: 'day...'`).
- `src/data/exercises/day21_30.js`: **10** DOM template (day 21–30).
- `src/core/storage.js`: key `jsLearningHub_v1`.
- `git count-objects -vH`: khoảng **96.8 MiB**.
- `../2.Education/client/package.json`: React 19.2.8, Vite ^6.2.0, Zustand ^5.0.15, Supabase ^2.116.0, React Router 7, Vitest, Oxlint.
- `../2.Education/vercel.json`: pattern `cd client && npm install && npm run build`, output `client/dist`, SPA rewrite.
- `../2.Education/supabase/migrations/0004_mistakes_sync.sql`: xác nhận bài học `INT → TEXT`.
- `../2.Education/supabase/schema.sql`: xác nhận policy cũ `FOR ALL USING (true)` trên leaderboard.
- `../2.Education/supabase/migrations/0020_gioi_han_phan_thuong.sql`: xác nhận bài học bảo vệ rewards phía server.
- `../3.BAPM_Knowledge/knowledge_base/curriculum_index.json`: 52 unit, 191 lesson, 2.249 step, 984 câu hỏi; canonical JSON + pipeline Python.

**Ghi chú:** đây là review read-only; không có file code hay file kế hoạch nào bị thay đổi trong quá trình review.
