# Design Instagram

Instagram is a globally distributed photo-sharing platform with an extreme **read-to-write asymmetry (~100:1)**, massive binary media storage, and personalized social feeds compiled from hundreds of followed accounts.

![Instagram Read/Write Split & Media Pipeline](images/sd-instagram.svg)

## 1. Requirements & Capacity Estimation

### Core Scope
- **Upload & View Photos:** Users upload images with captions/locations; followers view them seamlessly.
- **Follow Graph & Home Feed:** Users follow others and scroll a reverse-chronological/ranked feed of recent photos from people they follow.
- **High Availability & Low Latency:** Feed generation `< 200 ms`; photo loads instantaneous globally via CDN; **eventual consistency** is acceptable for feeds.

### Scale & Storage Math (500M Users, 1M DAU Active Uploaders)

| Metric | Calculation | Estimated Scale |
|---|---|---|
| **New Photos / Day** | `2M photos/day` | **~23 uploads/sec** (Peak ~100/s) |
| **Read Feed QPS** | `100:1` read-to-write | **~2,300+ feed req/s** |
| **Daily Media Storage** | `2M × 200 KB` (avg compressed photo) | **~400 GB/day** |
| **10-Year Media Storage** | `400 GB × 365 × 10` | **~1.46 PB** (Object Storage) |
| **Metadata Storage (10 yrs)** | `7.3B photos × 500 bytes` | **~3.65 TB** (fits easily in sharded DB) |

## 2. Read/Write Service Separation & Data Schema

### Why Split Upload Service from Feed Read Service?
Uploading a 5 MB photo over slow mobile 4G holds an HTTP connection open for several seconds, consuming web worker threads. If uploads and feed reads share the same server pool, a burst of uploads starves fast `50 ms` feed reads. Deploying **dedicated Upload and Read microservices** lets each scale independently.

### Core Entities
- **Users:** `user_id (PK)`, `username`, `email`, `created_at`
- **Photos:** `photo_id (PK — 64-bit Snowflake)`, `user_id`, `s3_url`, `caption`, `lat`, `lon`, `created_at`
- **UserFollow:** `(follower_id, followee_id)` composite PK

## 3. Sharding by Time-Sortable Snowflake PhotoID

### Problem with Sharding by `user_id`
Sharding photos by `user_id` causes **celebrity hotspots** (one user with 50M followers pins a single shard) and forces rebalancing when a power user uploads 100K photos.

### Solution: Shard by 64-Bit Time-Sortable `photo_id`
Embed the **epoch timestamp in the high bits** of `photo_id` (Snowflake ID: `41 bits timestamp + 10 bits shard/node ID + 12 bits auto-increment sequence`):
- Photos distribute uniformly across shards (no single-user hotspot).
- Sorting by `photo_id DESC` automatically yields reverse-chronological order without an extra secondary timestamp index!
- Keep `photo_id` globally unique across datacenters without a central DB lock.

## 4. Newsfeed Generation & Global Media Delivery

1. **Image Pipeline & CDN:** Upload Service streams raw images to S3, triggers async workers to generate responsive WebP/JPEG thumbnails (`320px`, `640px`, `1080px`), and serves all images via **Global Edge CDNs** (CloudFront/Akamai).
2. **Pre-Computed Feed Cache:** Instead of querying 200 followed users on every app open (expensive scatter-gather), background Feed Workers pre-compute the top 500 `photo_id`s per active user in Redis (`Feed Cache`).
3. **Hybrid Celebrity Handling:** Regular users fan-out photo IDs on write into followers' Redis feeds; celebrities (>100K followers) skip fan-out on write and get merged dynamically at read time—preventing write amplification storms.
4. **Pagination:** Always use **cursor-based pagination** (`WHERE photo_id < last_seen_id LIMIT 20`) instead of `OFFSET`, which degrades linearly and shifts rows when new photos arrive.
