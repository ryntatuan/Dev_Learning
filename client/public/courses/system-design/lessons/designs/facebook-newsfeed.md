# Design Facebook Newsfeed

Unlike a purely chronological Twitter feed, Facebook Newsfeed combines **bi-directional friend graphs**, **rich multi-media posts**, and **real-time ML affinity ranking** to assemble a personalized top-K stream in under `200 ms`.

![Facebook Newsfeed Generation & Ranking Pipeline](images/sd-facebook-newsfeed.svg)

## 1. Requirements & Scale Estimation

### Functional & Non-Functional Scope
- Users publish text, photos, and videos to friends and Pages.
- Opening the app renders a ranked Newsfeed combining posts from up to 5,000 friends and hundreds of followed Pages.
- Feed generation latency **`< 200 ms p95`**; newly published posts appear in active friends' feeds within **5 seconds** (eventual consistency).

| Metric | Estimate | Notes |
|---|---|---|
| **DAU** | `300M – 1B DAU` | Average user fetches feed ~5 times/day |
| **Feed Read QPS** | `1.5B ÷ 10^5` → **`~15K – 50K QPS`** | Peak bursts 3x higher |
| **Feed RAM Footprint** | `300M DAU × 500 IDs × 8 bytes` | **~1.2 TB Redis RAM** (IDs only, ~20–30 memory nodes) |

## 2. Two Core Services: Feed Generation vs. Feed Publishing

### A. Feed Generation Service (Write & Async Ranking Path)
1. User Alice publishes a post → **Post Service** persists the post to sharded Post DB and uploads media to S3/CDN.
2. Post event enters Kafka → **Feed Generator Workers** query the **Social Graph DB** for Alice's active friends.
3. For each active friend, a lightweight ranking model scores the candidate post using **Affinity** (how often Bob interacts with Alice), **Content Weight** (video > photo > text link), and **Time Decay**.
4. Workers insert `(post_id, score)` into each active friend's **Feed ID Cache** (Redis Sorted Set `ZADD`, capped at top 500 items).

### B. Feed Publishing Service (Read Path)
1. When Bob opens Facebook, **Feed Publisher** reads the top 20 `post_id`s from Bob's Redis cache (`ZREVRANGE`).
2. For Pages/Celebrities Bob follows (>50K followers, skipped during fan-out), the Publisher pulls their latest posts on demand and merges them into the candidate set.
3. Publisher batch-hydrates post bodies, author avatars, live like/comment counts from the **Post Cache / User Cache**, and returns CDN URLs for media.

## 3. Caching & Sharding Architecture

| Cache Tier | Partitioning Strategy | What It Holds |
|---|---|---|
| **Feed ID Cache** | Sharded by `user_id` | Sorted list of top `500` `(post_id, score)` per active user |
| **Post Object Cache** | Sharded by `post_id` | Serialized post text, CDN media URLs, metadata |
| **Social Graph Cache** | Sharded by `user_id` | Adjacency lists (friend IDs, muted accounts, followed pages) |
| **Live Counters Cache** | Sharded by `post_id` | Real-time reaction/comment counts flushed asynchronously to DB |

## 4. Real-Time Updates & Ranking Pitfalls

- **Push vs. Pull for New Posts Indicator:** Instead of aggressively shifting the screen while Bob is reading, notify clients via lightweight SSE/WebSocket ("3 new posts available") and let Bob tap to pull the latest top slice.
- **Cold-Start / Returning Users:** Never pre-populate Redis feeds for dormant users who haven't opened the app in 30 days. Detect a cache miss on login and build their initial feed dynamically via the pull path.
- **Pagination Stability:** Because ML scores shift over time, attach a **session snapshot cursor** or track `seen_post_ids` in a compact Bloom filter per session so users never see duplicate posts while scrolling down.
