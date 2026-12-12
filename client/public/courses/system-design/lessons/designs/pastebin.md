# Design Pastebin

## System Architecture Overview

![Design Pastebin diagram 1](images/pastebin-overview.png)
![Design Pastebin diagram 2](images/pastebin-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Users paste raw text/code snippets and receive a unique short share URL.
- Custom alias support and configurable expiration TTL (e.g., 10 min, 1 day, never).
- Read-only retrieval via short URL with optional burn-after-reading or rate limits.

### Non-Functional Requirements
- High availability and low read latency for snippet retrieval.
- Durable storage for text payloads up to 10 MB per paste.

## Back-of-the-Envelope Estimation

Suppose 1M new pastes/day (~12 writes/s) and 5:1 read-to-write ratio (~60 reads/s). Storing 10 KB average paste for 10 years totals ~36 TB (object storage + metadata DB).

## Core API & Data Model

`createPaste(api_dev_key, content, custom_url?, expire_date?)` returning share URL; `getPaste(paste_key)` returning content; `deletePaste(api_dev_key, paste_key)`.

## High-Level Design & Scaling Bottlenecks

Application servers delegate unique 6-char keys to a standalone **Key Generation Service (KGS)** backed by unused/used key tables, store small metadata (`paste_key`, `content_url`, `expires_at`) in a DB, and persist raw text blobs in distributed **Object Storage (S3)** fronted by an LRU **Read Cache** and a periodic **Cleanup Service**.
