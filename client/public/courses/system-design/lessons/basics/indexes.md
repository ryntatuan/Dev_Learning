# Database Indexes

Without an index, finding one row in a 100-million-row table requires a **full table scan (`O(N)`)** reading gigabytes from disk. A database index is an auxiliary data structure that trades extra disk space and slightly slower writes for logarithmic or constant-time lookups (`O(log N)` / `O(1)`).

## 1. Core Index Data Structures

| Index Type | Internal Structure | Time Complexity | Supported Queries | Used By |
|---|---|---|---|---|
| **B-Tree / B+Tree** | Balanced multi-way search tree with linked leaf pages | `O(log N)` | Exact match (`=`), ranges (`<, >, BETWEEN`), `ORDER BY`, prefix `LIKE 'abc%'` | PostgreSQL, MySQL InnoDB, Oracle |
| **LSM-Tree (Log-Structured Merge)** | In-memory MemTable + append-only WAL + immutable sorted SSTables | Fast `O(1)` writes; `O(log N)` reads (assisted by Bloom filters) | Write-heavy time-series, chat logs, event ingestion | Cassandra, RocksDB, HBase, ScyllaDB |
| **Hash Index** | In-memory hash table mapping key → row pointer | `O(1)` | Exact equality (`=`) only — **no range scans or sorting** | Redis, Postgres Hash index |
| **Inverted Index** | Token/word → sorted list of document IDs (postings list) | `O(1)` token lookup + list intersection | Full-text search, hashtag queries, log search | Elasticsearch, Lucene, Twitter Search |
| **Spatial Index (QuadTree / R-Tree / Geohash)** | Hierarchical 2D bounding boxes or space-filling curves | `O(log N)` | Nearby radius search (`ST_DWithin`), map bounding boxes | PostGIS, Yelp, Uber |

## 2. Composite Indexes & The Leftmost Prefix Rule

When you create a composite B-Tree index on `(user_id, status, created_at)`:

```sql
CREATE INDEX idx_orders_user_status_date
ON orders (user_id, status, created_at DESC);
```

The database sorts entries first by `user_id`, then by `status`, then by `created_at`.

| Query `WHERE` Clause | Uses Index Efficiently? | Why |
|---|---|---|
| `WHERE user_id = 42` | **Yes** | Matches leftmost column |
| `WHERE user_id = 42 AND status = 'paid'` | **Yes** | Matches leftmost prefix `(user_id, status)` |
| `WHERE user_id = 42 AND status = 'paid' ORDER BY created_at DESC` | **Yes (Zero sort)** | Exact index order match |
| `WHERE status = 'paid'` | **No (Full Scan)** | Skips leading `user_id` column |
| `WHERE user_id = 42 AND created_at > '2026-01-01'` | **Partial** | Uses `user_id`, scans all statuses for that user |

> **Rule of Thumb (Equality First, Range Last):** Put high-selectivity equality columns (`=`) first in a composite index, and range/sort columns (`>`, `<`, `ORDER BY`) last.

## 3. Covering Indexes & The Cost of Over-Indexing

### Covering Index (Index-Only Scan)
If an index includes every column referenced by a `SELECT` query (e.g., `CREATE INDEX ... ON users (email) INCLUDE (id, role)`), the database answers the query straight from the index pages without touching the main table heap—cutting disk I/O in half.

### Why You Should Never Index Every Column
Every additional index adds measurable overhead:
1. **Write Amplification:** Every `INSERT`, `UPDATE`, or `DELETE` must synchronously update *every* index on that table.
2. **Storage & RAM Pressure:** Indexes consume disk space and compete for the database's RAM buffer pool; if working indexes spill out of RAM, read latency spikes from microseconds to milliseconds.
3. **Maintenance Overhead:** B-Tree page splits and LSM-tree compactions consume background CPU and disk IOPS.
