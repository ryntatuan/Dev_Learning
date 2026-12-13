# Forward & Reverse Proxies

A **proxy server** is an intermediary sitting between a client and a destination server. Depending on *which side* of the network boundary it protects, it acts as either a **Forward Proxy** or a **Reverse Proxy**.

## 1. Forward Proxy vs. Reverse Proxy

| Dimension | Forward Proxy | Reverse Proxy |
|---|---|---|
| **Protects / Represents** | **Clients** (sits in front of users) | **Origin Servers** (sits in front of backends) |
| **Who Knows Its Existence?** | Client configures it; origin server only sees proxy IP | Server owner deploys it; client thinks it *is* the origin |
| **Primary Use Cases** | Corporate content filtering, egress firewall, anonymizing client IP | TLS termination, load balancing, caching, WAF/DDoS shield, API gateway |
| **Real-World Examples** | Squid, corporate VPN gateway, Zscaler | Nginx, Envoy, Cloudflare, HAProxy, AWS API Gateway |

## 2. Five Production Superpowers of a Reverse Proxy

1. **TLS Termination & Connection Pooling:** Offloads expensive TLS handshakes from app servers and maintains warm HTTP/2 / keep-alive connections to backends.
2. **Response Caching & Compression:** Caches static assets or cacheable GET responses (`Cache-Control`) and compresses payloads with Brotli/Gzip before sending over slow mobile networks.
3. **Request Coalescing (Collapsed Forwarding):** When 500 clients request the exact same uncached resource at the same millisecond, the reverse proxy merges them into **one** origin request and fans the response back to all 500 clients—preventing thundering herds.
4. **Security & Rate Limiting:** Hides internal topology and server IPs, strips malformed headers, enforces token-bucket rate limits, and blocks SQLi/XSS bots at the edge.
5. **Canary Releases & Protocol Translation:** Routes 5% of traffic to a new release (`v2`) or translates external REST/JSON requests into internal gRPC calls.

> **Proxy vs. Load Balancer:** Every reverse proxy can load-balance across multiple upstreams, and modern L7 load balancers (Nginx, Envoy, ALB) *are* reverse proxies. Even with only **one** backend server, a reverse proxy still pays for itself via TLS termination, compression, and security headers.

## 3. Operational Pitfalls to Watch

- **Header Spoofing:** Always configure your backend to trust `X-Forwarded-For` and `X-Forwarded-Proto` *only* from your reverse proxy's private subnet—otherwise attackers can forge IPs to bypass rate limits.
- **Buffer & Timeout Tuning:** Misaligned timeouts (e.g., proxy idle timeout longer than backend keep-alive timeout) cause sporadic `502 Bad Gateway` errors under load.
- **Single-Node Bottleneck:** Deploy reverse proxies in redundant auto-scaling groups across availability zones so the edge tier never caps throughput.
