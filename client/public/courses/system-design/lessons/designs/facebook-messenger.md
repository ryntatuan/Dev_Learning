# Design Facebook Messenger (1:1 & Group Chat)

## System Architecture Overview

![Design Facebook Messenger (1:1 & Group Chat) diagram 1](images/facebook-messenger-overview.png)
![Design Facebook Messenger (1:1 & Group Chat) diagram 2](images/facebook-messenger-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Real-time 1-on-1 and small group text/media messaging with delivery/read receipts.
- Online/last-seen presence indicators and persistent searchable chat history.

### Non-Functional Requirements
- Bi-directional low-latency push delivery (< 200 ms) via persistent WebSocket connections.
- Strict per-conversation message ordering using client/server sequence IDs.

## Back-of-the-Envelope Estimation

500M DAU, 40 messages/user/day -> 20B messages/day (~230K messages/s), requiring wide-column storage (HBase/Cassandra) partitioned by `(channel_id, message_seq)`.

## Core API & Data Model

Persistent WebSocket channel to **Chat Server** mapped in **Redis Presence Cache** (`user_id -> gateway_server_id`), plus offline push via APNs/FCM.

## High-Level Design & Scaling Bottlenecks

**Stateful Connection Gateways** hold open WebSockets per user. When User A sends a message, Gateways look up User B’s Gateway via a **Session Lookup Cache**, persist asynchronously to **Wide-Column DB** (ordered by `message_id`), and forward immediately (or enqueue offline push notification).
