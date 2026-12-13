# Design Twitter (Microblogging & Fan-Out)

Twitter's defining systems engineering challenge is not storing 280-character text—it is assembling personalized **Home Timelines** in `< 100 ms` for hundreds of millions of readers when some accounts have 50 followers and others have 100 million followers.

![Twitter Hybrid Fan-Out Timeline Architecture](images/sd-twitter.svg)

## 1. Requirements & Capacity Estimation

### Scope & SLAs
- Post tweets (text + optional image/video), follow/unfollow users, view **Home Timeline** (tweets from everyone you follow) and **User Timeline**.
- **Read-Heavy (`~100:1`):** Timelines are read orders of magnitude more often than tweets are posted.
- **Eventual Consistency:** A new tweet appearing on a follower's feed 1–3 seconds later is completely acceptable; **high availability** and fast loads win.

| Metric | Estimate | Notes |
|---|---|---|
| **DAU / Active Readers** | `200M DAU` | Heavy mobile burst traffic |
| **Tweet Writes** | `400M tweets/day` → **`~5,000 writes/sec`** | Peak ~15K writes/sec during live sports/news |
| **Timeline Reads** | `~20B views/day` → **`~230,000 reads/sec`** | Must serve almost exclusively from RAM |
| **Text Storage / Year** | `400M × 300B × 365` → **`~44 TB/year`** | Media stored separately on S3 + CDN |

## 2. The Core Trade-Off: Fan-Out on Write vs. Fan-Out on Read

| Approach | How It Works | Strengths | Fatal Weakness |
|---|---|---|---|
| **Pull (Fan-Out on Read)** | When Bob opens Twitter, query DB for all 500 people Bob follows, merge & sort top 50 tweets | Zero write amplification; instant tweet posting | Terrible read latency (`O(N_following)` DB queries on every app open!) |
| **Push (Fan-Out on Write)** | When Alice posts, async workers push `tweet_id` into the Redis timeline list of every follower | **O(1) read latency** — Home Timeline is a single Redis `LRANGE`! | **Celebrity Problem:** A user with 50M followers triggers 50M Redis writes per tweet, choking queues for minutes |
| **Hybrid Fan-Out (Twitter Production)** | **Push** for regular users (`< 100K` followers); **Pull & merge** at read time for celebrities (`>= 100K` followers) | Combines `< 50 ms` Redis reads with zero celebrity write storms | Slightly more complex Timeline Merger service |

> **Key Memory Optimization:** Never cache full tweet JSON inside every follower's Redis timeline! Cache only compact **8-byte `tweet_id`s** (capped at the latest ~800 IDs per active user). Hydrate tweet text, author avatars, and like counts in batch from a shared **Tweet Object Cache**. Also skip fan-out for **inactive users** who haven't logged in for > 30 days—recompute their timeline on demand if they return.

## 3. Data Partitioning & Storage Layout

- **Tweets Table:** Sharded by time-sortable 64-bit **`tweet_id` (Snowflake)** so recent tweets spread uniformly across shards and sort chronologically without hot-user shards.
- **Social Graph (Followers / Following):** Stored in an adjacency store (FlockDB / Redis + sharded MySQL) partitioned by `user_id` for fast `getFollowers(uid)` and `getFollowees(uid)` lookups.
- **Media:** Images and video transcodes bypass app storage completely and live on Object Storage (S3) behind Global Edge CDNs.

## 4. Deep Dive: Handling Edge Cases & Bottlenecks

1. **Duplicate / Hot Tweets:** Viral retweets hit the same `tweet_id` millions of times per minute—replicate hot tweet objects across multiple local app caches and Redis read replicas.
2. **Timeline Pagination:** Use cursor-based pagination (`max_id = last_tweet_id`) for consistent scrolling even while new tweets enter the top of the list.
3. **Failure Recovery:** If a Redis timeline shard restarts cold, fall back gracefully to the **Pull path** against the Tweet DB for that user while warming the cache asynchronously.
