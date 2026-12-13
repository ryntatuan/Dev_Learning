# Design Dropbox (Cloud Storage & Sync)

Cloud file synchronization platforms like Dropbox and Google Drive must keep folders across laptops, phones, and web browsers bit-for-bit consistent while minimizing network bandwidth, handling offline edits cleanly, and guaranteeing **ACID metadata integrity**.

![Dropbox Delta Chunking & Multi-Device Sync](images/sd-dropbox.svg)

## 1. Requirements & Scale Estimation

### Core Requirements
- Upload, download, edit, share, and restore historical versions of files across multiple devices.
- **Delta Sync:** Editing 10 KB inside a 200 MB presentation must *not* re-upload 200 MB.
- **Offline Support:** Edits made offline queue locally and reconcile safely upon reconnection.
- **Strict Metadata Consistency:** File hierarchy, versions, and chunk manifests must never corrupt (`ACID`).

### Capacity Math (500M Users, 100M DAU)
- Average 200 files/user → `100 Billion` files stored.
- Average file size `100 KB` → **`10 PB` total storage** (significantly reduced by cross-user deduplication!).
- Active connections: tens of millions of desktop/mobile clients maintaining lightweight sync notifications.

## 2. Client-Side Architecture (The Secret to Fast Sync)

A naive web uploader cannot achieve Dropbox-grade responsiveness. The desktop agent has four focused modules:

1. **File System Watcher:** Subscribes to OS file events (`inotify` / `FSEvents` / `ReadDirectoryChangesW`) to detect saves, renames, or deletes immediately.
2. **Chunker:** Splits every file into fixed **4 MB chunks** and computes a **SHA-256 content hash** for each chunk. Only chunks whose hashes changed are uploaded (**delta sync** + automatic **deduplication**!).
3. **Internal Local DB (SQLite):** Stores the client's last synced file paths, versions, and chunk hashes so diffs compute locally in milliseconds without hitting the network.
4. **Indexer & Sync Client:** Uploads changed chunks to Block Servers, commits the new chunk list to the Metadata DB, and listens to the Sync Service for remote edits from other devices.

## 3. Server-Side Components: Block Storage vs. Metadata DB

| Component | Responsibility | Storage Choice |
|---|---|---|
| **Block Servers** | Receive 4 MB chunks, verify SHA-256, compress, encrypt at rest, deduplicate | **Amazon S3 / GCS** (immutable content-addressed chunks) |
| **Metadata DB** | Store `users`, `workspaces`, `files`, `file_versions`, and ordered `chunk_hashes[]` | **ACID Relational SQL** (MySQL/Postgres sharded by `namespace_id`) |
| **Synchronization Service** | Receive metadata commits, detect version conflicts, fan out delta notifications | Stateless pool + **Message Queue** (per-device notification channel) |

> **Why Content-Addressed Immutable Chunks Are Genius:** Because every chunk is keyed by its `SHA-256` hash and never overwritten, **version history and rollback** cost zero extra file copies—a file version is simply a lightweight JSON array of chunk hashes! And if 10,000 users upload the exact same PDF textbook, S3 stores those chunks only **once**.

## 4. Handling Sync Notifications & Offline Conflicts

- **Long Polling / WebSockets for Deltas:** Devices open a long-lived connection to the Sync Service. When Laptop A commits version `v4` of `budget.xlsx`, the Sync Service pushes a tiny delta message (`{ fileId, version: 4, changedChunks: [hash9] }`) to Phone B, which fetches only `hash9` from S3.
- **Optimistic Concurrency & Conflict Resolution:** Every commit sends `expected_parent_version = 3`. If Laptop A and Laptop B both edited offline against `v3`:
  - First device to reach Metadata DB wins (`v3 → v4`).
  - Second device's commit fails the optimistic version check (`409 Conflict`) and saves a non-destructive copy (`budget (Laptop B's conflicted copy).xlsx`) so **user data is never silently overwritten**.
