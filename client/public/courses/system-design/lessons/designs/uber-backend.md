# Design Uber Backend (Ride Matching)

Unlike Yelp—where restaurants sit still for years—Uber tracks **millions of moving drivers broadcasting GPS coordinates every 4 seconds** while atomically matching riders without ever double-booking a driver.

![Uber Real-Time Location Stream & Ride Dispatch](images/sd-uber-backend.svg)

## 1. Requirements & High-Frequency Write Math

### Core Requirements
- **Real-Time Driver Tracking:** Active drivers emit `(driver_id, lat, lon, status)` pings every **4 seconds**.
- **Ride Dispatch & Matching:** When a rider requests a trip, find the nearest available drivers by **real road ETA** (not straight-line distance!), offer the trip, and lock the driver exclusively upon acceptance.
- **Live Trip Telemetry:** Stream the matched driver's live car marker to the rider over WebSockets/SSE.

| Metric | Calculation | Estimated Scale |
|---|---|---|
| **Active Drivers** | `1M` online drivers pinging every `4s` | **`~250,000 location writes/sec`** |
| **Daily Rides** | `20M trips/day` | `~230 match requests/sec` (Peak `~1,000/s` NYE/rain) |
| **Location RAM** | `1M active drivers × ~100 bytes` | **`~100 MB` active state** (tiny RAM, massive write churn!) |

## 2. Why Yelp's QuadTree Fails for Uber (And How Uber Fixes It)

Updating a global QuadTree **250,000 times per second** causes massive lock contention and tree splits/merges as cars drive across cell boundaries.

### Uber's Spatial Solution: Google S2 Cells / H3 Hexagons + In-Memory Hash Map
1. **Fixed Hierarchical Cells (S2 / H3):** Divide each city into fixed-size hexagonal cells (Uber **H3**) or hierarchical spherical squares (**Google S2**, e.g., ~1 km² cells). A car moving 10 meters inside the same cell requires **zero tree rebalancing**!
2. **Two-Tier Location Index:**
   - **Driver Location Hash Table (RAM / Redis):** Maps `driver_id → { lat, lon, cell_id, updated_at, status }` updated directly on every 4-second ping (`O(1)`).
   - **Cell-to-Drivers Set:** Only updates when a driver actually crosses into a *new* `cell_id` (removing `driver_id` from old cell set, adding to new cell set)—slashing spatial index mutations by **90%+**!
3. **City-Based Sharding:** Drivers in Tokyo never match riders in London. Partitioning Location & Dispatch clusters **by City / Region** isolates failures and keeps latency local (`< 30 ms`).

## 3. Ride Matching, ETA Routing & Preventing Double-Booking

1. **Candidate Discovery:** Rider requests pickup at `(lat, lon)`. The **Matching Engine (Dispatch)** queries the rider's H3 cell + surrounding ring of cells to fetch the 10–20 nearest `AVAILABLE` drivers.
2. **Real Road ETA Ranking:** Straight-line distance ignores rivers, highways, and one-way streets! Dispatch calls the **Routing / ETA Service** (Contraction Hierarchies over road graphs + live traffic speeds) to rank drivers by actual driving minutes.
3. **Atomic Driver Lock (Zero Double-Booking):**
   - Dispatch attempts an atomic state transition (`AVAILABLE → OFFERED` with a **15-second Redis TTL lock / CAS version check**) on the top driver.
   - Only one Dispatch worker can win the lock—preventing two simultaneous riders from offering trips to the same driver!
   - If the driver rejects or times out after 15 seconds, the lock releases and Dispatch immediately offers the trip to Driver #2.
   - Upon acceptance, transition driver state to `ON_TRIP` and write the trip record durably into the **Trip State Store (ACID DB)**.

## 4. Fault Tolerance & Reliability

- **Replicating Ephemeral Location State:** Replicate in-memory Location Index shards to hot standbys; even if a whole shard crashes cold, active drivers re-populate 100% of live positions automatically within **4 seconds** from their next GPS ping!
- **Notification Pub/Sub:** Once matched, the Rider subscribes to the Driver's live tracking channel so location updates stream cleanly over WebSockets until drop-off.
