# Sharding & Data Partitioning

When a single database server runs out of disk, memory, or write IOPS, **sharding** splits a logical dataset into smaller independent partitions (**shards**) distributed across multiple machines so reads and writes scale horizontally.

![Consistent Hashing & Database Sharding](images/sd-sharding-hashing.svg)

## 1. Partitioning Strategies

| Strategy | How Data Is Split | Strengths | Major Pitfalls |
|---|---|---|---|
| **Horizontal Partitioning (Sharding)** | Splits **rows** across shards (e.g., Users A–M on Shard 1, N–Z on Shard 2) | Scales writes & storage linearly; identical schema everywhere | Cross-shard joins, distributed transactions, rebalancing cost |
| **Vertical Partitioning** | Splits **tables or columns** by domain (Users DB, Photos DB, Billing DB) | Isolates heavy blobs from hot metadata; simple to reason about | Eventually one single hot table (e.g., `messages`) still grows too big |
| **Directory-Based Partitioning** | A lookup service maps each key to its exact shard ID | Total flexibility to move tenants without changing hash math | Lookup service becomes a latency hop & potential SPOF (must be cached/replicated) |

## 2. Choosing a Sharding Key (Partition Criterion)

Picking the right **shard key** is the single most irreversible database decision in system design.

| Method | Example | Pros | Cons |
|---|---|---|---|
| **Range-Based** | `created_at` by month or `zip_code` ranges | Efficient range scans (`WHERE date BETWEEN ...`) | **Hotspot risk:** all current writes hit the latest time shard |
| **Hash-Based** | `hash(user_id) % N` or Consistent Hashing | Uniform write & storage distribution | Destroys range-scan locality; naive `mod N` forces massive reshuffling when `N` changes |
| **Composite Key** | `(tenant_id, created_at)` | Keeps one tenant's timeline co-located for fast queries | Very large enterprise tenants ("celebrities") can still skew one shard |

> **Golden Rule for Shard Keys:** Choose a high-cardinality key that appears in 95%+ of your hot queries so requests route to **one single shard** instead of scattering across all shards.

## 3. Hard Challenges Introduced by Sharding

1. **Cross-Shard Joins:** Performing SQL `JOIN`s across physical machines is prohibitively slow.
   - *Mitigation:* Denormalize read views, store redundant summary fields (e.g., author name + avatar URL on posts), or join in application memory for small batches.
2. **Referential Integrity & Foreign Keys:** Databases cannot enforce foreign-key constraints across separate shard servers.
   - *Mitigation:* Enforce integrity in application logic and run async reconciliation jobs.
3. **Celebrity / Hot-Key Skew:** One viral celebrity account (`user_id = 42`) generates 100x more traffic than average users on the same shard.
   - *Mitigation:* Add a random suffix (`42_0`..`42_9`) to spread celebrity writes across multiple shards, or serve hot profiles exclusively from replicated Redis caches.
4. **Rebalancing Shards:** Adding new servers when existing shards reach 80% disk utilization.
   - *Mitigation:* Use **Consistent Hashing with Virtual Nodes** or pre-allocate logical shards (e.g., 1,024 logical partitions mapped onto 16 physical machines) so moving a logical shard requires zero re-hashing.
