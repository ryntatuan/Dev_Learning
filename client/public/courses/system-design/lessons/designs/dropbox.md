# Design Dropbox (Cloud Storage & Sync)

## System Architecture Overview

![Design Dropbox (Cloud Storage & Sync) diagram 1](images/dropbox-overview.png)
![Design Dropbox (Cloud Storage & Sync) diagram 2](images/dropbox-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Upload, download, edit, and delete files & folders from any synced device.
- Automatic near-real-time synchronization across multiple user devices.
- Support offline edits with conflict resolution and file version history.

### Non-Functional Requirements
- ACID-level consistency on file metadata so clients never view corrupted partial uploads.
- Bandwidth efficiency via delta chunking (only modified 4 MB chunks re-upload).

## Back-of-the-Envelope Estimation

Assume 500M total users, 100M DAU, 200 files/user average, storing 100 PB+ raw chunks in replicated object storage.

## Core API & Data Model

Client Watcher monitors local filesystem -> Chunker splits into 4 MB blocks -> Block Server stores deduplicated SHA-256 chunks -> Metadata Server updates SQL chunk list -> Notification Service pushes deltas via long-polling/WebSockets.

## High-Level Design & Scaling Bottlenecks

Four core client pieces (**Internal DB**, **Chunker**, **Watcher**, **Indexer**) communicate with **Block Servers** (cloud S3/blob store), **Metadata DB** (sharded ACID SQL with Redis cache), **Message Queue Service** (request/response sync topics), and **Synchronization Service** broadcasting change events.
