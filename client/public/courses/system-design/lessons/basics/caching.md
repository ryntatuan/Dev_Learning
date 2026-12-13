# Caching & CDN Strategies

Caching exploits **locality of reference**—recently or frequently requested data is likely to be requested again soon. Serving hot data from memory (`< 1 ms`) or a nearby CDN edge PoP (`~10 ms`) instead of disk or origin databases cuts latency by 10x–100x and absorbs massive read spikes.

![Multi-Layer Caching & CDN Architecture](images/sd-caching-patterns.svg)

## 1. Multi-Layer Caching Hierarchy

| Layer | Examples | Typical Latency | Best Suited For |
|---|---|---|---|
| **Browser / Client Cache** | `Cache-Control`, ETag, Service Worker | `0 ms` (local) | Immutable JS/CSS bundles, user avatars |
| **Edge CDN (PoP)** | Cloudflare, CloudFront, Fastly | `10 – 30 ms` | Images, HLS video segments, SSG/ISR HTML |
| **Distributed App Cache** | Redis Cluster, Memcached | `0.5 – 2 ms` | User profiles, session state, ranked feeds, hot DB rows |
| **Database Buffer Pool** | Postgres shared buffers, InnoDB pool | `1 – 5 ms` | Hot B-Tree index pages & recently read disk blocks |

## 2. Cache Read & Write Patterns

Choosing the right cache topology depends on your read/write ratio and tolerance for stale data.

| Pattern | How It Works | Pros | Cons |
|---|---|---|---|
| **Cache-Aside (Lazy Loading)** | App checks Redis first; on miss, reads DB and populates Redis | Only caches actually requested data; Redis outage degrades gracefully | First read suffers cache miss penalty; risk of stale data until TTL expires |
| **Write-Through** | App writes to cache, which synchronously writes to DB before returning | Cache and DB stay strongly consistent | Higher write latency (2 sequential writes); caches rarely read rows |
| **Write-Back (Write-Behind)** | App writes to cache and returns immediately; cache flushes to DB asynchronously | Ultra-fast write throughput; coalesces multiple writes to same key | **Data loss risk** if cache node crashes before flushing to disk |
| **Write-Around** | Writes bypass cache directly to DB; cache fills lazily on read | Prevents write-heavy logs from flooding cache RAM | Recently written items incur a cache miss on their first read |

> **Default Interview Choice:** Start with **Cache-Aside + explicit invalidation on write + short TTL** (e.g., 5–15 minutes). It works cleanly for 90% of read-heavy web services.

## 3. Eviction Policies

Because RAM is finite and expensive, caches must evict entries when full:

- **LRU (Least Recently Used):** Evicts the item untouched for the longest time. Best general-purpose default for timelines, short URLs, and profiles.
- **LFU (Least Frequently Used):** Tracks access frequency and keeps consistently popular items even if momentarily idle.
- **FIFO (First In, First Out):** Simple ring queue; ignores popularity.
- **TTL (Time-To-Live):** Automatically expires entries after a fixed duration so stale data self-heals.

## 4. Three Classic Production Cache Failures

1. **Thundering Herd (Cache Stampede):** A single ultra-hot key expires and 10,000 concurrent requests miss simultaneously, hammering the primary DB.
   - *Fixes:* Request coalescing (single-flight lock), probabilistic early refresh, or staggered TTL jitter (`ttl + random(0, 60s)`).
2. **Cache Penetration:** Attackers query non-existent IDs (`user_id = -999`), bypassing the cache every time and hitting the DB.
   - *Fixes:* Cache negative results (`NULL` with a short 30s TTL) or place a **Bloom Filter** in front of the DB.
3. **Cache Avalanche:** Thousands of keys expire at the exact same second (or a Redis cluster restarts), triggering a massive DB spike.
   - *Fixes:* Add random jitter to every TTL, use Redis Sentinel/Cluster replicas, and enforce circuit breakers.
