# Design Facebook Messenger (1:1 & Group Chat)

Real-time messaging flips traditional web assumptions upside down: traffic is **write-heavy (`1:1` read-to-write)**, connections are **stateful persistent WebSockets**, and messages must preserve strict chronological order across multiple devices even when recipients go offline.

![Real-Time Chat (Messenger) WebSocket Architecture](images/sd-facebook-messenger.svg)

## 1. Requirements & Capacity Estimation

### Functional & Non-Functional Requirements
- Real-time 1-on-1 and Group Chat (up to 500 members) with delivery/read receipts (`Sent ✓`, `Delivered ✓✓`, `Read`).
- Online/offline presence indicators and multi-device sync (phone + laptop receive the same history).
- Push notifications (`APNs` / `FCM`) when recipients are offline.
- **Low latency (`< 100 ms` delivery)** and **strict message durability & ordering**.

| Metric | Formula / Estimate | Scale |
|---|---|---|
| **DAU / Messages** | `500M DAU × 40 msgs/day` | **20 Billion messages/day** (~230K writes/sec, Peak ~600K/s) |
| **Daily Storage** | `20B × 100 bytes` avg text | **~2 TB/day** (~3.6 PB over 5 years, excluding media) |
| **Concurrent Sockets** | `50M+` simultaneous active devices | ~1,000 stateful Chat Gateways (`~50K–100K` sockets each) |

## 2. Stateful WebSocket Routing & Presence

Because User A and User B are typically connected to **different** Chat Servers:

1. **Connection Registration:** When User B opens the app, `Chat Server 2` authenticates the WebSocket and writes `user_B → gw_2` into a distributed **Presence & Session Cache (Redis)** with a heartbeat TTL (e.g., 30 seconds).
2. **Message Delivery Flow (A → B):**
   - User A sends `{ channelId, clientMsgId, text }` over WebSocket to `Chat Server 1`.
   - `Chat Server 1` assigns a monotonically increasing sequence/Snowflake `message_id`, persists the message to **HBase/Cassandra**, and sends a `Sent ✓` ACK back to A.
   - `Chat Server 1` looks up `user_B` in Redis:
     - **Online (`gw_2`):** Routes the message via internal RPC / Pub-Sub to `Chat Server 2`, which pushes it down B's WebSocket and returns `Delivered ✓✓`.
     - **Offline (no active gateway):** Enqueues a push notification job to **APNs / FCM**. When B reconnects later, B syncs missed messages (`WHERE message_id > last_synced_id`).

## 3. Why Wide-Column Storage (HBase / Cassandra) Wins for Chat

Chat workloads perform **massive random writes** paired with **recent range reads** ("load last 50 messages in Channel X").

- **Storage Engine Fit:** HBase and Cassandra use **LSM-Trees**, turning high-throughput message inserts into sequential append-only writes with zero B-Tree lock contention.
- **Schema Design:**
  - **Partition Key:** `channel_id` (co-locates every message in one conversation on the same shard!)
  - **Clustering Key:** `message_id DESC` (Snowflake ID or per-channel monotonic sequence)
  - Fetching the latest 50 messages becomes a single fast sequential range read on one partition!

> **Handling Group Chat Fan-Out:** For small groups (`<= 500` members), the Chat Gateway fetches `member_ids` for `channel_id` and routes a copy of the notification to each online member's gateway (while storing the actual message text **once** under `channel_id`—never duplicating message rows per user!).

## 4. Ordering, Deduplication & Presence Storms

- **Guaranteed Ordering:** Relying on client device clocks fails because phones drift by seconds or minutes. Always order messages by **server-assigned per-channel sequence IDs** (or Snowflake IDs generated on the channel's coordinator).
- **Idempotent Retries:** Clients attach a UUID `client_msg_id` to every outgoing message so flaky subway reconnects never create duplicate "Hello!" bubbles.
- **Preventing Presence Fan-Out Storms:** Do not broadcast every online/offline heartbeat to all 500 friends instantly! Instead, **lazy-pull** presence only for friends currently visible in the user's open chat list, and debounce disconnect events by 10–15 seconds to ignore brief elevator signal drops.
