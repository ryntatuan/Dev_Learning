# Consistent Hashing

When distributing keys across `N` cache servers or database shards, naive modulo hashing (`server = hash(key) % N`) works only while `N` stays fixed. The moment you add or remove a single node, almost **100% of keys remap to different servers**, triggering a catastrophic cache miss storm or terabytes of database reshuffling.

![Consistent Hashing & Database Sharding](images/sd-sharding-hashing.svg)

## 1. Why Modulo Hashing Breaks Under Scaling

Suppose you have `N = 4` Redis nodes (`0, 1, 2, 3`) and one node crashes (`N = 3`):

| Key Hash | `hash % 4` (Before) | `hash % 3` (After) | Remapped? |
|---|---|---|---|
| `10` | Server `2` | Server `1` | **Yes** |
| `11` | Server `3` | Server `2` | **Yes** |
| `12` | Server `0` | Server `0` | No |
| `13` | Server `1` | Server `1` | No |
| `14` | Server `2` | Server `2` | No |
| `15` | Server `3` | Server `0` | **Yes** |

Roughly **`(N - 1) / N` (~75% to 99%)** of all keys move! For a Redis cluster serving 500K QPS, a sudden 90% cache miss rate instantly collapses the primary database.

## 2. How the Consistent Hash Ring Works

Consistent hashing maps both **servers** and **data keys** onto the same circular hash space (e.g., `0` to `2^32 - 1` using SHA-1 / MurmurHash):

1. **Place Servers on the Ring:** Hash each server's IP or ID (`hash("node-A")`) to place it at a point on the circle.
2. **Route a Key:** Hash the data key (`hash("user:42")`), locate that point on the ring, and walk **clockwise** until you hit the first server node.
3. **Adding a Server:** Insert `node-D` onto the ring. Only the keys situated between `node-D` and its immediate counter-clockwise neighbor move to `node-D`—leaving the rest of the cluster untouched!
4. **Removing a Server:** If `node-B` fails, only `node-B`'s keys smoothly fall forward clockwise to `node-C`.

$$\text{Keys remapped on scale change} \approx \frac{K}{N}$$

Instead of remapping nearly all `K` keys, consistent hashing moves only `1/N` of the dataset (the theoretical minimum).

## 3. Solving Data Skew with Virtual Nodes (Vnodes)

With only 3 or 4 physical servers placed directly on the ring, random hash positions can create wildly uneven arcs—one server might own 60% of the ring while another owns 8%.

**Solution — Virtual Nodes (Vnodes):**
- Instead of placing `Node A` at **1** point on the ring, hash it **100–200 times** (`"node-A#1"`, `"node-A#2"`, ..., `"node-A#150"`) interleaved evenly around the circle.
- **Uniform Load Balance:** With 150 vnodes per physical machine, standard deviation of key distribution drops below ~5%.
- **Heterogeneous Hardware:** Give a 64 GB RAM server `200` vnodes and a 32 GB server `100` vnodes so traffic scales proportionally to capacity.
- **Smooth Crash Recovery:** When one physical server dies, its 150 small vnode slices are absorbed evenly across *all* surviving servers instead of overwhelming a single clockwise neighbor.

> **Where Consistent Hashing Runs in Production:** Amazon DynamoDB, Apache Cassandra (token rings), Akamai CDN edge routing, Discord Guild routing, and Envoy/NGINX consistent-hash load balancing.
