# Design Twitter Search (Inverted Index)

Full-text search across hundreds of millions of live tweets cannot rely on SQL `LIKE '%keyword%'` scans. Real-time search engines build a **distributed in-memory Inverted Index** queried via parallel **Scatter-Gather** aggregation.

![Distributed Inverted Index & Scatter-Gather Search](images/sd-twitter-search.svg)

## 1. Requirements & Scale Estimates

- **Real-Time Indexing:** Newly posted tweets must become searchable within **1–2 seconds**.
- **Multi-Word Queries:** Support boolean queries (`"system design" AND interview`) returning the top 100 most recent/relevant tweets in **`< 100 ms p99`**.
- **Scale:** `400M new tweets/day` (`~5K writes/sec`), `500M search queries/day` (`~6K reads/sec`).
- **In-Memory Index Footprint:** Assuming ~15 indexed words/tweet × 2 years (`~300B tweets`), storing `word → [tweet_ids]` takes tens of terabytes across RAM shards—easily served horizontally by a fleet of memory-optimized nodes.

## 2. How an Inverted Index Works

An **Inverted Index** flips the normal document structure from `document → words` into **`normalized_token → sorted list of document IDs (postings list)`**:

| Token | Postings List (`tweet_id` sorted newest-first) |
|---|---|
| `caching` | `[90412, 90388, 90105, ...]` |
| `redis` | `[90412, 90211, 90105, ...]` |
| `sharding` | `[90399, 90204, ...]` |

### Ingestion Tokenization Pipeline
1. Lowercase & strip punctuation.
2. Remove high-frequency stop words (`the`, `is`, `at`).
3. Apply stemming/lemmatization (`scaling → scale`).
4. Append the 64-bit `tweet_id` to each token's postings list.

For a multi-word query (`caching AND redis`), the engine simply intersects the two sorted postings lists in `O(min(L1, L2))` time → `[90412, 90105]`.

## 3. Sharding Strategy: Document-Based vs. Term-Based

This is the **#1 architectural decision** interviewers look for in a search design:

| Sharding Strategy | How Index Is Split | Query Pattern | Pros & Cons |
|---|---|---|---|
| **Term-Based Sharding** | Partition by word (`A–C` on Shard 1, `D–F` on Shard 2) | Queries hit only the shards owning the query words | **Severe hotspots** (viral hashtags like `#WorldCup` melt one shard); multi-word intersection transfers huge postings lists over the network; updating one tweet touches 15 shards |
| **Document-Based Sharding (Winner)** | Partition by **`tweet_id`** (`hash(tweet_id) % N`) | **Scatter-Gather:** Aggregator queries all shards in parallel and merges top-K results | **Zero hot-word skew!** Every shard indexes 100% of one tweet locally; multi-word intersection happens locally in RAM; trivial to add shards |

> **Production Enhancement — Tiered Indexing:** Partition shards by **Recency + `tweet_id`**. Keep the last 7 days of tweets in an ultra-fast **Real-Time RAM Tier** (95% of Twitter searches only care about breaking news!) and query older SSD-backed **Archive Shards** only when the user scrolls deeper or selects an older date range.

## 4. Fault Tolerance & Tail-Latency Mitigation

- **Index Replication:** Each index shard runs an active-active replica pair so a single machine crash never drops results from the scatter-gather merge.
- **Tail-Latency Hedging:** Because Scatter-Gather waits for the *slowest* shard (`max(shard_latencies)`), set strict per-shard timeouts (e.g., `60 ms`)—returning 98% complete results in `65 ms` beats waiting 3 seconds for one straggling shard!
- **Hot Query Caching:** Cache top trending hashtag results in Redis for `5–10 seconds` to shield index shards during viral breaking events.
