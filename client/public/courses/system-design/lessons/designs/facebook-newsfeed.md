# Design Facebook Newsfeed

## System Architecture Overview

![Design Facebook Newsfeed diagram 1](images/facebook-newsfeed-overview.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Publish status updates, photos, and links; aggregate friends and followed pages into a ranked Newsfeed.
- Support infinite scroll pagination and dynamic engagement ranking updates.

### Non-Functional Requirements
- Serve initial feed payload in < 2 seconds.
- Fan-out latency < 5 seconds for typical friend posts.

## Back-of-the-Envelope Estimation

300M DAU loading feed ~5 times/day -> ~17,500 feed requests/s; cache top ~500 FeedItemIDs per active user (~1 KB/post reference).

## Core API & Data Model

`getUserFeed(user_id, before_cursor, limit)`, `publishPost(user_id, body, media_refs)`.

## High-Level Design & Scaling Bottlenecks

**Feed Generation Service** consumes post-creation queues, resolves friend lists via **Graph DB**, scores items with a **Ranking Engine** (affinity, weight, time decay), caches pre-computed feed IDs in **Memory Store**, and hydrates post bodies + media via CDN when **Feed Publishing Service** serves the client.
