# Design Yelp (Proximity Search)

Location-based discovery platforms like Yelp and Google Maps Nearby must search **500 million places** by `(latitude, longitude, radius)` in under `100 ms`. Standard 1D B-Tree indexes fail on 2D coordinates because filtering `lat BETWEEN ... AND lon BETWEEN ...` forces intersecting two massive row sets.

![Yelp Spatial Proximity Search (QuadTree Replicas)](images/sd-yelp.svg)

## 1. Requirements & Capacity Estimation

- **Nearby Search:** Return all businesses within `radius` (e.g., 5 km) of `(lat, lon)`, optionally filtered by category and sorted by rating/distance.
- **CRUD Places:** Business owners add, update, or close listings (very low write volume compared to search reads).
- **Scale:** `500M` total places, `100K` search QPS; **read-heavy (`> 1000:1`)** where eventual consistency (a newly added cafe appearing in search 15 minutes later) is completely fine!

### Memory Footprint of the Spatial Index
Each QuadTree leaf entry only needs `{ place_id (8B), lat (8B), lon (8B) } = 24 bytes`:
- `500M places × 24 bytes = 12 GB` (+ tree pointers ≈ **`~16–20 GB total RAM`**)!
- Because the entire planet's spatial index fits comfortably inside **one single modern server's RAM**, horizontal scaling is effortlessly achieved via **read replicas** (or sharded by region/city for even faster rebuilds).

## 2. Comparing 2D Spatial Indexing Approaches

| Approach | How It Works | Pros | Cons |
|---|---|---|---|
| **Fixed 2D Grid** | Divides Earth into equal square grid cells (`grid_id`) | Dead simple SQL index (`WHERE grid_id IN (...)`) | **Severe density skew:** Manhattan has 50,000 businesses in one cell while the Sahara has 0! |
| **Geohash** | Interleaves lat/lon bits into a Base32 string (`9q8yy`) where shared prefixes = proximity | Native string prefix index in Redis (`GEOADD`/`GEOSEARCH`) or SQL | Edge-case boundary discontinuities (adjacent points on opposite sides of equator/meridian have different prefixes → must always query 8 neighboring cells) |
| **Dynamic QuadTree (Yelp Classic)** | Recursively splits any grid cell containing `> 500` places into 4 quadrants (NW, NE, SW, SE) | **Adapts automatically to density!** Tiny blocks in Tokyo, giant tiles over oceans; `O(log N)` search | Tree lives in RAM; mutating nodes live requires locking or periodic snapshot rebuilds |

## 3. QuadTree Query Flow & Neighbor Traversal

1. **Locate Leaf Grid:** Starting from the root node (whole Earth), walk down the QuadTree matching `(user_lat, user_lon)` until hitting the leaf node (`<= 500` places).
2. **Expand to Neighbors:** If the leaf holds fewer than `K` results (or doesn't cover the full search radius), traverse **doubly-linked sibling pointers** between leaf nodes (or walk up to the parent quadrant) to inspect neighboring cells.
3. **Exact Distance Filter:** Filter collected candidate `place_id`s using the **Haversine formula** to trim corners outside the circular radius.
4. **Hydrate Full Details:** Fetch business names, photos, hours, and reviews in batch from a **Redis Business Cache / Sharded Places DB** keyed by `place_id`.

## 4. Handling Updates, Sharding & Fault Tolerance

- **Sharding Strategy:** Shard QuadTrees by `location_id` (uniform distribution, requires Scatter-Gather across shards via a **QuadTree Aggregator**) or by **Geographic Region** (single-shard queries, requires extra replicas for dense metro shards like NYC/London).
- **Zero-Lock Updates:** Since Yelp listings rarely change second-to-second, keep the live QuadTree **read-only in RAM** for lock-free reads, batch business edits in a secondary DB, and swap in freshly rebuilt QuadTree snapshots (or apply batched updates) asynchronously.
- **Crash Recovery:** Rebuilding a 500M-point QuadTree from SQL takes several minutes; prevent cold-start downtime by replicating every QuadTree shard (Primary + Standby) and persisting serialized tree checkpoints to S3.
