# System Design Interview Playbook

System design interviews are open-ended engineering conversations rather than trivia tests. Interviewers evaluate how clearly you scope ambiguity, justify architectural trade-offs with numbers, and identify bottlenecks before they break production.

## 1. The 4-Step Interview Framework

Follow a disciplined 45-minute cadence so you never run out of time before discussing scaling and failure modes.

| Phase | Time Budget | Primary Goal | Concrete Deliverables |
|---|---|---|---|
| **1. Scope & Requirements** | 5 min | Eliminate ambiguity early | Functional scope, Non-functional SLAs (latency, availability, consistency), out-of-scope items |
| **2. Back-of-the-Envelope Math** | 5 min | Anchor design in real scale | Read/write QPS, peak QPS (2–3x), 5-year storage, egress bandwidth, hot-cache RAM |
| **3. High-Level Architecture & API** | 15 min | Establish end-to-end data flow | Core REST/RPC contracts, DB schema, primary diagram (Client → LB → App → Cache/DB/Queue) |
| **4. Deep Dive & Bottlenecks** | 20 min | Prove senior systems judgment | Partitioning keys, hot-spot mitigation, replication failover, cache invalidation, monitoring |

> **Interview Trap:** Never jump straight into drawing Kafka and Kubernetes in minute 2. A design for 50 QPS looks completely different from a design for 500,000 QPS—always quantify traffic and read/write ratios first.

## 2. Latency Numbers Every Engineer Should Know

Memorize these order-of-magnitude latencies to justify caching, batching, and regional placement decisions on the spot.

| Operation | Typical Latency | Relative Scale | Architectural Implication |
|---|---|---|---|
| L1 / L2 CPU cache reference | `0.5 – 7 ns` | Instant | Keep hot loops CPU-cache friendly |
| Main memory (RAM) read | `100 ns` | 1x baseline | In-memory indexes (Redis, QuadTree) serve sub-ms |
| NVMe SSD random read | `16 – 100 µs` | ~1,000x RAM | Great for LSM-tree / B-Tree storage engines |
| Same-datacenter network round-trip | `0.5 ms` | ~5,000x RAM | Microservice fan-out still adds tail latency |
| HDD random disk seek | `4 – 10 ms` | ~100,000x RAM | Avoid random HDD seeks; append sequentially (WAL) |
| Cross-continent packet (US ↔ EU) | `150 ms` | ~1,500,000x RAM | Use global Edge CDNs & regional read replicas |

## 3. Back-of-the-Envelope Estimation Cheat Sheet

Use rounded powers of 10 so mental math stays fast and error-free under interview pressure.

### Quick Conversion Constants

| Metric | Rounded Value | Formula Shortcut |
|---|---|---|
| Seconds per day | `~86,400` → **`10^5` sec/day** | `100M req/day ÷ 10^5 ≈ 1,000 QPS` |
| Seconds per month | `~2.5 × 10^6` sec | `2.5M req/month ≈ 1 QPS` |
| Peak traffic multiplier | **`2x – 5x` average QPS** | Size stateless fleets & rate limiters for peak |
| 80/20 Cache Rule | **20% hot items = 80% reads** | `Daily read bytes × 0.20 = Redis RAM target` |
| 5-Year Storage | `Daily bytes × 365 × 5` | Multiply by `3x` for replication factor |

### Typical Payload Sizes

- **UUID / 64-bit ID:** `8 – 16 bytes`
- **Tweet / Short metadata row:** `300 – 500 bytes`
- **Compressed thumbnail / photo:** `100 – 300 KB`
- **1 minute of 1080p video:** `~50 MB` (multiple bitrates after transcoding)

## 4. Production Bottleneck Checklist

Before wrapping up any system design, walk through your diagram left-to-right and verify every single point of failure:

1. **Single Points of Failure (SPOF):** Are load balancers active-passive/active-active? Do databases have multi-AZ standbys?
2. **Hot Partitions (Celebrity Problem):** Does one viral user ID or trending post overwhelm a single shard or Redis node?
3. **Read vs. Write Asymmetry:** For 100:1 read-heavy apps, introduce CDN + Redis cache-aside + read replicas. For write-heavy streams, use append-only logs (Kafka) and LSM-tree stores (Cassandra/HBase).
4. **Data Consistency & Concurrency:** Where do you truly need strict ACID transactions (seat locking, payments), and where is eventual consistency acceptable (view counts, newsfeeds)?
5. **Observability & Backpressure:** Track p50/p95/p99 latencies, cache hit ratio, queue lag, and dead-letter queue depth; enforce rate limits and circuit breakers at the API gateway.

> **Rule of Thumb:** Simplicity beats premature complexity. Start with a clean monolithic service and primary SQL database, then introduce sharding, queues, or specialized indexes **only** when your capacity math proves a bottleneck.
