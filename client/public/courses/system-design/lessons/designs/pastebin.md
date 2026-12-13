# Design Pastebin

Pastebin allows developers to store and share raw code snippets or logs via compact URLs. Architecturally, it resembles TinyURL with one decisive twist: payloads range from **kilobytes up to 10 MB**, forcing strict separation between compact metadata and heavy blob storage.

![Pastebin Architecture (Metadata vs Object Blobs)](images/sd-pastebin.svg)

## 1. Requirements & Scale Estimates

### Functional & Non-Functional Requirements
- Upload plain text up to **10 MB**, optionally choosing a custom key and expiration TTL.
- Retrieve paste content via a short URL (`GET /:pasteKey`) with high availability and low latency.
- Read-heavy workload (`5:1` read-to-write ratio) with strong durability—once created, a paste must never vanish before its expiration date.

### Back-of-the-Envelope Estimation

| Metric | Formula / Assumption | Estimated Scale |
|---|---|---|
| **Daily Writes** | 1M new pastes/day ÷ `10^5` s | **~12 writes/sec** |
| **Daily Reads** | 5M reads/day (`5:1` ratio) | **~60 reads/sec** |
| **Average Paste Size** | `10 KB` average (max `10 MB`) | **10 GB/day** new text |
| **10-Year Storage** | `10 GB × 365 × 10` | **~36 TB** raw blobs (~3.6B pastes) |
| **Hot Cache (20%)** | `20% × 5M reads × 10 KB` | **~10 GB Redis RAM** |

## 2. Core API & Storage Split

### REST Endpoints
```http
POST /api/v1/pastes
Body: { "content": "...", "customKey": "optional", "expireMinutes": 1440 }
Response 201: { "pasteKey": "x7Kp2q", "url": "https://paste.dev/x7Kp2q" }

GET /api/v1/pastes/:pasteKey
Response 200: { "content": "...", "createdAt": "...", "expiresAt": "..." }
```

### Why Separate Metadata DB from Object Storage (S3)?
Storing multi-megabyte text blobs directly inside MySQL/PostgreSQL bloats B-Tree pages, evicts hot indexes from the DB buffer pool, and slows down backups and replication.

| Store | What Lives Here | Why It Fits |
|---|---|---|
| **Metadata DB (SQL / NoSQL)** | `paste_key`, `content_s3_path`, `user_id`, `created_at`, `expires_at` (~200 bytes/row) | Compact rows (`~720 GB` over 10 years), fast indexed lookups & TTL scans |
| **Object Storage (Amazon S3 / GCS)** | Raw text payloads (gzip-compressed) keyed by `paste_key` | Virtually infinite durability (11 nines), cheap storage, native CDN integration |
| **Read Cache (Redis)** | Hot paste contents (capped at e.g. `<= 256 KB` per entry) | Absorbs viral paste traffic spikes in `< 1 ms` without touching S3 |

## 3. Key Allocation, Caching & Cleanup

1. **Key Generation Service (KGS):** Just like TinyURL, a pre-populated KGS allocates unique 6–7 character Base62 keys in memory batches to guarantee zero write collisions.
2. **Abuse & Rate Limiting:** Because each paste can be up to 10 MB, enforce per-IP token-bucket rate limits at the API Gateway and reject oversized payloads before buffering them into memory (stream directly to S3 via presigned uploads for large files).
3. **Expiration & Deletion:** Check `expires_at` lazily on read (returning `410 Gone`), while a background sweeper periodically deletes expired metadata rows and issues batch S3 object deletions (or uses native S3 Lifecycle expiration rules).

> **Interview Insight:** Mentioning **gzip compression** on text pastes is an easy senior-level bonus—source code and log files typically compress **4x–6x**, cutting S3 storage and egress bandwidth costs by ~75%.
