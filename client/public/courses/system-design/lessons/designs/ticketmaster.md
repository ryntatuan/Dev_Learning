# Design Ticketmaster (Concurrency & Seat Booking)

Ticketmaster's core challenge is not steady daily browsing—it is surviving **extreme flash-sale concurrency spikes** (1,000,000 fans clicking the exact same 20,000 stadium seats at 10:00:00 AM) while guaranteeing **zero double-bookings** and fair **5-minute checkout holds**.

![Ticketmaster Seat Reservation & Concurrency Control](images/sd-ticketmaster.svg)

## 1. Requirements & Concurrency Guarantees

### Functional & Non-Functional Requirements
- Search events by city/artist, inspect interactive stadium seat maps, hold selected seats for **5 minutes** during payment, and confirm tickets.
- **Strict Strong Consistency (ACID) on Booking:** Two users must *never* purchase the exact same seat (`Seat A-12`).
- **Temporary Holds with Auto-Release:** If a user abandons checkout or their card declines, held seats must automatically return to the available pool after 5 minutes.
- **Flash-Sale Survivability:** Absorb 100x burst traffic without collapsing the relational database.

## 2. Database Choice & Seat Lifecycle State Machine

Unlike social feeds, ticketing requires **ACID transactions and row-level locking**—making a relational database (**PostgreSQL / MySQL**, sharded by `event_id`) the right core ledger.

### Seat State Transitions
Every seat row in `event_seats (event_id, seat_id, status, reserved_by, reserved_until, version)` follows a strict state machine:

| Status | Meaning | Transition Trigger |
|---|---|---|
| `AVAILABLE` | Open for selection | Initial state or expired hold release |
| `RESERVED` | Temporarily locked for 5 min | User clicks "Checkout" (atomic lock acquired) |
| `BOOKED` | Permanently sold | Payment webhook confirms capture |

## 3. Solving Concurrency: Pessimistic vs. Optimistic vs. Distributed TTL Locks

| Concurrency Mechanism | How It Prevents Double-Booking | Pros & Cons |
|---|---|---|
| **Pessimistic Row Lock (`SELECT ... FOR UPDATE`)** | SQL transaction locks selected seat rows until commit/rollback | 100% ACID safe; **never hold DB locks across a 5-minute user checkout** (exhausts DB connections instantly!) |
| **Optimistic Locking (`version` column)** | `UPDATE event_seats SET status='RESERVED', version=version+1 WHERE seat_id=X AND status='AVAILABLE' AND version=V` | Zero long DB locks; clean retry/409 feedback; high conflict retry churn during hot flash sales |
| **Hybrid: Redis TTL Hold + Short ACID Commit (Production Winner)** | 1) Acquire fast **Redis `SET seat:{event}:{id} {uid} NX EX 300`** hold. 2) Run short `< 20 ms` ACID SQL update marking `RESERVED` + `reserved_until`. 3) Confirm `BOOKED` after Stripe/payment callback. | Sub-millisecond rejection of duplicate clicks, zero long-held DB locks, automatic 5-min TTL expiration, and full SQL durability! |

> **Critical Design Rule:** **NEVER** keep a database transaction open while waiting for a user to type their credit card number! Always use a short (< 50 ms) transaction to set `status = 'RESERVED', reserved_until = NOW() + 5 min`, release the DB connection, and run a second short transaction when payment succeeds (`WHERE status = 'RESERVED' AND reserved_by = uid AND reserved_until > NOW()`).

## 4. Surviving Flash Sales: Virtual Waiting Room & Read Caching

1. **Virtual Waiting Lobby (Admission Control):** When Taylor Swift tickets go live, put incoming fans into a **FIFO Queue / Waiting Room** at the edge (Cloudflare Workers / Redis Queue). Admit only e.g. `2,000 users/sec` into the live Booking Service so database CPU stays healthy at 60% instead of thrashing to 100% failure.
2. **Read/Write Separation for Seat Maps:** Static event pages (venue info, poster, dates) serve from CDN. Live seat availability maps read from **Redis caches** updated asynchronously via DB change events (accepting 1–2s visual staleness on the map, because the real atomic truth is enforced when clicking "Reserve").
3. **Payment Idempotency & Edge Cases:** Attach an `idempotency_key` (`booking_id`) to payment gateway calls. If payment succeeds 2 seconds after the 5-minute hold expired and someone else took the seat, the confirmation SQL check fails cleanly and automatically triggers a full refund!
