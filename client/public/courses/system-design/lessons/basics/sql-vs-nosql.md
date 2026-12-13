# SQL vs. NoSQL Databases

Choosing a database is rarely about "which is newer"—it is about matching your **access patterns, consistency guarantees, schema stability, and scaling ceiling** to the right storage engine.

## 1. Relational (SQL) vs. Non-Relational (NoSQL)

| Dimension | SQL (PostgreSQL, MySQL, Oracle) | NoSQL (MongoDB, Cassandra, Redis, DynamoDB) |
|---|---|---|
| **Data Model** | Normalized tables with strict schemas & foreign keys | Key-value, Document, Wide-Column, or Graph |
| **Transactions** | Native multi-row **ACID** transactions & joins | Usually single-document/partition atomic; BASE / tunable consistency |
| **Scaling Pattern** | Vertical first + Read Replicas + Sharding (Citus/Vitess) | Designed from day one for horizontal sharding across commodity nodes |
| **Query Flexibility** | Arbitrary ad-hoc `JOIN`, `GROUP BY`, window functions | Optimized strictly for **pre-defined access patterns** (partition key lookups) |
| **Best Fit** | Financial ledgers, inventory, booking, relational apps | Massive write ingestion, social timelines, caching, flexible catalogs |

## 2. The Four Families of NoSQL Databases

| NoSQL Family | Representative Systems | Core Strength | Classic Use Case |
|---|---|---|---|
| **Key-Value** | Redis, DynamoDB, Memcached | Sub-millisecond `O(1)` lookup by key | Sessions, caches, rate limiters, leaderboards |
| **Document** | MongoDB, Firestore, Couchbase | Nested JSON documents; schema evolves cleanly per record | Product catalogs, CMS articles, user profiles |
| **Wide-Column** | Apache Cassandra, HBase, ScyllaDB | LSM-tree write throughput + range scans by clustering key | Chat message history (Messenger), IoT telemetry, time-series |
| **Graph** | Neo4j, Amazon Neptune | Fast multi-hop traversal (`O(edges)` vs expensive SQL joins) | Social friend-of-friend graphs, fraud rings, recommendation engines |

## 3. Decision Matrix: When to Pick Which

### Choose SQL (PostgreSQL / MySQL) When:
- You need **strict ACID transactions** across multiple rows/tables (e.g., debiting Account A and crediting Account B, reserving concert seats in Ticketmaster).
- Your data is inherently relational and queried from multiple unpredictable angles (reporting, admin filters, joins).
- Your scale fits comfortably under ~5–10 TB and ~50K QPS (which covers 95% of real-world products with read replicas + Redis caching!).

### Choose NoSQL When:
- Write volume exceeds what a single primary SQL node can sustain (`> 100K writes/sec`) and you need linear horizontal write scaling (Cassandra / DynamoDB).
- You store massive unstructured or rapidly evolving JSON documents where migrations across billions of rows are costly.
- You require sub-millisecond in-memory data structures (Redis sorted sets, streams, pub/sub) or deep graph traversals.

> **Polyglot Persistence:** Real production architectures combine both! For example, Uber and Instagram use **PostgreSQL/MySQL** for billing and core accounts, **Redis** for hot feeds/presence, **Cassandra/HBase** for massive event/chat logs, and **S3** for immutable media blobs.
