# CAP Theorem, ACID & BASE

In a single-node database, data is always consistent and available as long as the machine is powered on. Once you replicate data across multiple machines over a network, **network partitions inevitably happen**—forcing an explicit trade-off between returning fresh data and staying online.

## 1. The CAP Theorem Explained

Eric Brewer's **CAP Theorem** proves that a distributed data store can guarantee at most **two** of three properties simultaneously:

- **Consistency (Linearizability — C):** Every read receives the most recent committed write or an error. All clients see the exact same view of data at the exact same instant.
- **Availability (A):** Every request received by a non-failing node receives a non-error response (without guaranteeing it contains the very latest write).
- **Partition Tolerance (P):** The system continues operating despite arbitrary message loss or network splits between nodes.

> **Key Reality Check:** In any distributed network, **P (Partition Tolerance) is mandatory** — networks *will* partition. Therefore, the real architectural choice during a network partition is strictly **CP vs. AP**!

| Mode | Behavior During a Network Partition | Real-World Examples | Right Choice For |
|---|---|---|---|
| **CP (Consistency + Partition Tolerance)** | Rejects writes/reads on the minority partition to prevent conflicting or stale data | ZooKeeper, etcd, HBase, Spanner, MongoDB (majority write concern) | Bank balances, distributed locks, seat reservations, leader election |
| **AP (Availability + Partition Tolerance)** | Both partitions keep accepting reads/writes and reconcile asynchronously once healed | Cassandra, DynamoDB (eventual read), DNS, CouchDB | Shopping carts, social feeds, view counters, likes, DNS records |

## 2. PACELC: What Happens When There Is NO Partition?

CAP only describes behavior *during* a partition. **PACELC** extends CAP for normal day-to-day operation:
- **If there is a Partition (`P`),** choose between **Availability (`A`)** and **Consistency (`C`)**.
- **Else (`E`),** when the network is healthy, choose between **Latency (`L`)** and **Consistency (`C`)**.

| System | During Partition (P) | Normal Operation (E) | Summary |
|---|---|---|---|
| **DynamoDB / Cassandra** | Availability (`PA`) | Low Latency (`EL`) | `PA/EL` — fast eventual reads |
| **PostgreSQL (Sync) / Spanner** | Consistency (`PC`) | Consistency (`EC`) | `PC/EC` — waits for quorum replication |
| **MongoDB (default)** | Consistency (`PC`) | Consistency (`EC`) | Single primary; tunable read preference |

## 3. ACID vs. BASE Transaction Models

| Property | ACID (Relational / Strong Consistency) | BASE (Eventual Consistency at Scale) |
|---|---|---|
| **Acronym** | **A**tomicity, **C**onsistency, **I**solation, **D**urability | **B**asically Available, **S**oft state, **E**ventually consistent |
| **Mental Model** | Strict pessimism — never allow invalid or half-applied states | Optimistic scale — stay fast and online; converge all replicas in milliseconds |
| **Concurrency Cost** | Row locks / MVCC / 2-Phase Commit overhead | Minimal lock contention; requires conflict resolution (CRDTs, LWW) |
| **Classic Example** | Transferring \$500 between two bank accounts | Propagating a profile bio edit to global read replicas |

### Isolation Levels Quick Reference (SQL)
1. **Read Uncommitted:** Allows dirty reads (almost never used).
2. **Read Committed (Postgres default):** Only reads committed rows; prevents dirty reads.
3. **Repeatable Read (MySQL default):** Snapshot isolation prevents non-repeatable reads.
4. **Serializable:** Strictest level — behaves as if transactions ran one by one; eliminates phantom reads & write skew at higher lock/retry cost.
