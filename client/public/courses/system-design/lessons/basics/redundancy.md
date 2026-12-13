# Redundancy & Failover

Hardware disks fail, network switches drop packets, and entire availability zones lose power. High-availability architectures assume failure is inevitable and eliminate every **Single Point of Failure (SPOF)** through redundancy, replication, and automated failover.

![Primary-Replica Replication & Automatic Failover](images/sd-replication-failover.svg)

## 1. Replication Topologies

| Topology | How Writes & Reads Work | Strengths | Trade-Offs |
|---|---|---|---|
| **Primary-Replica (Single Leader)** | All writes go to Primary; WAL streams to Read Replicas | Simple conflict-free writes; scales read-heavy workloads linearly | Replication lag causes stale reads; primary failover takes seconds |
| **Multi-Leader (Active-Active)** | Multiple regional leaders accept local writes and sync asynchronously | Low write latency globally; survives full-region outage | **Write conflicts** (e.g., two regions edit the same row concurrently) |
| **Leaderless (Quorum — Dynamo/Cassandra)** | Client writes to `W` nodes and reads from `R` nodes out of `N` (`W + R > N`) | Zero leader failover downtime; extreme write availability | Complex conflict resolution (vector clocks, Last-Write-Wins), read repair |

## 2. Synchronous vs. Asynchronous Replication

- **Synchronous Replication:** Primary waits until at least one standby confirms writing the WAL to disk before returning `200 OK`.
  - *Guarantee:* **Zero data loss (RPO = 0)** on primary crash.
  - *Cost:* Higher write latency (extra network round-trip) and write stalls if the sync standby becomes unreachable.
- **Asynchronous Replication:** Primary commits locally and returns immediately; replicas pull WAL logs in the background.
  - *Guarantee:* Ultra-low write latency and high throughput.
  - *Cost:* Recent writes (milliseconds to seconds) may be lost if the primary suffers catastrophic disk failure before replication catches up.
- **Semi-Synchronous (Production Sweet Spot):** Require **1** in-region standby to ACK synchronously for durability while replicating to distant cross-region replicas asynchronously.

## 3. Failover Mechanics & Split-Brain Prevention

When the primary stops sending heartbeats to the consensus coordinator (**ZooKeeper, etcd, or Raft**):

1. **Failure Detection:** Multiple monitors confirm the primary is unreachable (avoiding false positives from a brief GC pause).
2. **Leader Election:** The coordinator elects the replica with the most up-to-date WAL offset as the new primary.
3. **Traffic Rerouting:** DNS, service discovery, or the DB proxy (PgBouncer / ProxySQL) redirects writes to the new primary.
4. **Fencing (Preventing Split-Brain):** If the old primary was merely partitioned (not dead) and wakes up thinking it is still leader, **fencing tokens** (monotonic epoch numbers) or STONITH reject any writes from the stale primary so two leaders never corrupt data.

## 4. RPO, RTO & Shared-Nothing Architecture

| Metric | Definition | Example Target (Payments) |
|---|---|---|
| **RPO (Recovery Point Objective)** | Maximum acceptable data loss measured in time | `0 seconds` (sync multi-AZ) |
| **RTO (Recovery Time Objective)** | Maximum acceptable downtime during failover | `< 30 seconds` (automated election) |

> **Shared-Nothing Architecture:** Every stateless app node operates independently with zero shared local disk or sticky RAM state. Any node can die mid-request and be replaced automatically without coordination.
