# Design a URL Shortener (TinyURL)

A URL shortener transforms long, unwieldy URLs into compact 6–7 character aliases (e.g., `https://tiny.co/a8X9k2`) that redirect users instantaneously with minimal latency and extreme read scalability.

![URL Shortening Service (TinyURL) Architecture](images/sd-short-url.svg)

## 1. Requirements & Scope

### Functional Requirements
1. Given a long URL, generate a unique, compact short URL (`POST /api/v1/urls`).
2. Clicking the short URL redirects to the original destination (`GET /:shortKey → 302 Found`).
3. Optional custom alias (`tiny.co/my-launch`) and configurable TTL expiration (default 5 years).

### Non-Functional Requirements
- **Read-Heavy Ratio (`100:1`):** Redirect reads massively outnumber link creations.
- **High Availability:** If the redirect tier goes down, every shared link across the internet breaks.
- **Low Latency:** Redirect resolution under `20 ms p99` via in-memory caching.
- **Unpredictability:** Short keys must not be trivially sequential (`1, 2, 3...`) to prevent enumeration scraping.

## 2. Back-of-the-Envelope Capacity Estimation

| Metric | Assumption / Formula | Estimated Scale |
|---|---|---|
| **Write QPS** | 500M new URLs/month ÷ `2.5 × 10^6` s | **~200 writes/sec** |
| **Read QPS** | `100 × 200` reads/sec | **~20,000 reads/sec** (Peak ~50K QPS) |
| **5-Year Total Objects** | `500M × 12 × 5` | **30 Billion URLs** |
| **Storage (5 Years)** | `30B × 500 bytes` per record | **~15 TB** (45 TB with 3x replication) |
| **Hot Cache (80/20 Rule)** | `20%` of daily reads (`1.7B × 500B × 0.2`) | **~170 GB Redis RAM** |
| **Key Space (Base62)** | `62^6 = 56.8B` / `62^7 = 3.5T` | **6–7 Base62 chars** (`[a-zA-Z0-9]`) |

## 3. Core API & Data Model

### REST Endpoints
```http
POST /api/v1/urls
Body: { "originalUrl": "https://...", "customAlias": "optional", "expiresAt": "2031-01-01" }
Response 201: { "shortKey": "a8X9k2", "shortUrl": "https://tiny.co/a8X9k2" }

GET /:shortKey
Response 302 Found
Location: https://original-destination.com/...
```

> **301 vs. 302 Redirect:** Use **`302 Found` (Temporary)** if you need click analytics—the browser hits your server on every click. Use **`301 Moved Permanently`** only if you want browsers/CDNs to cache the redirect permanently and slash origin read load.

### Database Schema (NoSQL Key-Value / Wide-Column)
Since URL records have no complex relational joins and scale to 30B rows, a horizontally sharded key-value store (DynamoDB / Cassandra) fits cleanly:
- **Primary Key:** `short_key` (VARCHAR 8 — Partition Key)
- **Attributes:** `original_url` (VARCHAR 2048), `user_id` (BIGINT), `created_at` (TIMESTAMP), `expires_at` (TIMESTAMP)

## 4. Deep Dive: Key Generation Service (KGS) & Scaling

### Why Naive Hashing Fails
Hashing `MD5(originalUrl)` and taking the first 6 Base62 characters suffers from **hash collisions** (requiring expensive read-before-write DB checks) and generates identical keys when two users shorten the same URL.

### Dedicated Key Generation Service (KGS)
1. **Offline Pre-Generation:** A background KGS pre-generates millions of unique random 6-char Base62 keys and stores them in two tables: `unused_keys` and `used_keys`.
2. **In-Memory Batch Allocation:** Each stateless URL App Server leases a batch of `1,000` keys from KGS into local RAM—eliminating cross-network synchronization on every write.
3. **Zero Collisions & Concurrency Safety:** KGS moves leased keys into `used_keys` inside an atomic transaction before handing them out; if an app server crashes, losing at most 1,000 unused keys out of 56.8 billion is negligible.
4. **TTL Cleanup Sweeper:** Lazy expiration on read (`if now > expires_at → return 404 & delete`) paired with a low-priority background cron purges expired keys and reclaims storage.
