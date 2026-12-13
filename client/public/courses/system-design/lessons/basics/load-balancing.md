# Load Balancing

A **Load Balancer (LB)** distributes incoming network traffic across a pool of backend servers so no single machine becomes overloaded and unhealthy instances are automatically removed from rotation.

![Multi-Tier Load Balancing & Health Checks](images/sd-load-balancing.svg)

## 1. Where Load Balancers Sit

Production systems deploy load balancing at **three distinct layers**, not just at the front door:

1. **Client → Web / Edge Tier:** Terminates TLS, mitigates DDoS, routes HTTPS requests to stateless web servers.
2. **Web Tier → Internal Microservices:** Decouples service discovery and spreads RPC traffic across internal pools (e.g., Envoy, Nginx, AWS ALB/NLB).
3. **Application Tier → Cache & Database Replicas:** Distributes read queries across read replicas or routes keys across cache shards.

## 2. Layer 4 vs. Layer 7 Load Balancing

| Feature | Layer 4 (Transport — TCP/UDP) | Layer 7 (Application — HTTP/gRPC) |
|---|---|---|
| **Routing Basis** | Source/destination IP and port only | URL path, HTTP headers, cookies, JWT, host |
| **TLS Termination** | Pass-through (no decryption needed) | Terminates TLS to inspect HTTP payloads |
| **Throughput & Latency** | Ultra-fast, minimal CPU overhead | Slightly higher CPU cost due to HTTP parsing |
| **Capabilities** | Connection forwarding, NAT | Path routing (`/api` vs `/static`), rate limiting, canary splits |
| **Examples** | AWS NLB, IPVS, HAProxy TCP mode | AWS ALB, Nginx, Envoy, Cloudflare |

> **Best Practice:** Use **L4** at the outermost network edge for ultra-high packet throughput, feeding into **L7** reverse proxies that handle TLS termination, auth headers, and intelligent path routing.

## 3. Load Balancing Algorithms

| Algorithm | How It Selects a Backend | Strengths | Watch Out For |
|---|---|---|---|
| **Round Robin** | Cycles sequentially (`A → B → C → A`) | Simple, zero state required | Assumes identical servers and equal request cost |
| **Weighted Round Robin** | Sends proportional traffic based on weight | Handles heterogeneous hardware (8-core vs 32-core) | Still ignores slow/hung requests |
| **Least Connections** | Picks server with fewest active connections | Ideal for long-lived or uneven requests (WebSockets, heavy DB queries) | Requires tracking live connection counts |
| **Least Response Time** | Combines active connections + lowest average latency | Adapts dynamically to degraded nodes | Sensitive to noisy latency spikes |
| **IP / Consistent Hash** | Maps client IP or key deterministically to one server | Maximizes local in-memory cache hit rates | Traffic skew if many users share one corporate NAT IP |

## 4. Health Checks & High Availability (Eliminating LB SPOF)

### Active vs. Passive Health Checks
- **Active checks:** The LB periodically pings `GET /healthz` (e.g., every 5s). If 3 consecutive checks fail, the server is drained from the pool until it recovers.
- **Passive checks:** The LB monitors real user traffic and ejects a backend if it emits repeated `5xx` errors or TCP timeouts.

### Preventing the Load Balancer from Becoming a SPOF
A single load balancer is itself a single point of failure. Production setups deploy redundant LB pairs:
- **Active-Passive:** A standby LB monitors the primary via heartbeats (VRRP/Keepalived) and takes over the floating virtual IP within seconds on failure.
- **Active-Active (DNS + Anycast):** Multiple LBs accept live traffic simultaneously via BGP Anycast or multi-A-record GeoDNS, doubling capacity while surviving node loss seamlessly.
