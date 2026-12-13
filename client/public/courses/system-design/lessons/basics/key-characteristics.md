# Key Characteristics of Distributed Systems

Before picking databases or message brokers, every architectural decision optimizes a specific balance of five core properties: **Scalability, Reliability, Availability, Efficiency, and Manageability**.

## 1. Scalability: Vertical vs. Horizontal

**Scalability** measures a system's ability to handle growing traffic, data volume, or computational load without degrading latency or error rates.

| Dimension | Vertical Scaling (Scale Up) | Horizontal Scaling (Scale Out) |
|---|---|---|
| **Mechanism** | Add more CPU, RAM, or NVMe to one machine | Add more commodity nodes behind a load balancer |
| **Complexity** | Low — no code changes, single-node ACID works | Higher — requires stateless apps, sharding, coordination |
| **Hard Ceiling** | Physical hardware limits & steep cost curve | Virtually unlimited across racks and regions |
| **Failover** | Single point of failure during upgrades/crashes | High resilience — traffic shifts to healthy peers |
| **Best Fit** | Early-stage SQL databases, single-node caches | Web tiers, distributed caches, massive storage clusters |

> **Key Insight:** Make application servers **stateless** (store sessions in Redis/JWT, files in S3) so horizontal auto-scaling takes seconds instead of requiring sticky sessions or data migration.

## 2. Reliability & Availability

Although closely linked, reliability and availability answer different operational questions:

- **Reliability:** The probability that a system executes correctly and preserves data integrity over a given period, even when hardware fails or networks drop packets.
- **Availability:** The percentage of time a system remains reachable and responsive to user requests.

$$\text{Availability} = \frac{\text{Uptime}}{\text{Uptime} + \text{Downtime}}$$

| Availability SLA | Allowed Downtime / Year | Allowed Downtime / Month | Typical Architecture |
|---|---|---|---|
| **99% (Two 9s)** | 3.65 days | 7.3 hours | Single server with manual recovery |
| **99.9% (Three 9s)** | 8.76 hours | 43.8 minutes | Load-balanced app tier + primary/standby DB |
| **99.99% (Four 9s)** | 52.6 minutes | 4.38 minutes | Multi-AZ auto-failover, zero-downtime deploys |
| **99.999% (Five 9s)** | 5.26 minutes | 26 seconds | Multi-region active-active with automated DNS failover |

> **Critical Distinction:** If a system is **reliable**, it is usually **available** — but an **available** system is *not* necessarily reliable (e.g., an API returning `200 OK` quickly while silently dropping writes or serving corrupted records).

## 3. Efficiency: Latency vs. Throughput

Efficiency evaluates how well a system turns hardware resources into useful work:

- **Latency (Response Time):** How long a single request takes from client send to response receipt (measured in `ms`). Always track **tail latency (`p95`, `p99`)**, not just averages—an average of 30ms can hide 1% of users waiting 4 seconds.
- **Throughput (QPS / Bandwidth):** Total volume of work processed per unit time (requests/sec, MB/sec).

| Scenario | Latency Priority | Throughput Priority |
|---|---|---|
| **Real-time search autocomplete** | Critical (`< 50ms p99`) | Moderate |
| **Nightly analytics / video transcoding** | Relaxed (seconds/minutes) | Critical (maximize MB/s) |
| **Payment checkout API** | High (`< 300ms p99`) | High + strict ACID durability |

## 4. Serviceability & Manageability

A distributed architecture that takes three days to debug during an outage will fail its SLA regardless of how clever its algorithms are.

- **Observability:** Structured logs, golden-signal metrics (Latency, Traffic, Errors, Saturation), and distributed tracing (`trace_id` across microservices).
- **Operability:** Automated schema migrations, blue-green or canary deployments, feature flags, and clear runbooks.
- **Fault Isolation:** Bulkheads, timeouts, bounded retries with exponential backoff + jitter, and circuit breakers so one slow downstream service never cascades into a full outage.
