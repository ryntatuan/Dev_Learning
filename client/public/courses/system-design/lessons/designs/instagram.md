# Design Instagram

## System Architecture Overview

![Design Instagram diagram 1](images/instagram-overview.png)
![Design Instagram diagram 2](images/instagram-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Upload and view photos/videos cleanly from mobile or web clients.
- Follow other users and load a chronological/ranked home feed of followed accounts.
- Search photos/users by tags and captions.

### Non-Functional Requirements
- Read-heavy workload (100:1 read:write); home timeline latency < 200 ms.
- Zero data loss on uploaded user media (high durability & replication).

## Back-of-the-Envelope Estimation

Suppose 500M total users, 1M daily active uploaders uploading 2M photos/day (~23 photos/s). At 200 KB average photo = 400 GB/day (~142 TB/year).

## Core API & Data Model

`uploadPhoto(user_id, media, caption)`, `followUser(user_id, target_id)`, `getNewsFeed(user_id, cursor)`.

## High-Level Design & Scaling Bottlenecks

Separate **Image Upload Service** (writes blobs to S3/Ceph and enqueues async thumbnail resizing workers, serving media via **CDN**) from **Read Service**. Shard photo metadata cleanly by `PhotoID` (64-bit Snowflake ID embedding epoch timestamp so recent photos sort without extra indexes). Pre-generate feeds for normal users and merge celebrity feeds at read time.
