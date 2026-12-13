# Design a Distributed Web Crawler

A web crawler systematically discovers, downloads, and refreshes billions of web pages to feed search engines or archival indexes. The real engineering challenge is not sending `HTTP GET`—it is enforcing **politeness, deduplication, DNS speed, and trap immunity** at internet scale.

![Polite Distributed Web Crawler Pipeline](images/sd-web-crawler.svg)

## 1. Requirements & Scale Estimation

### Core Requirements
- **Scale:** Crawl **15 Billion pages** every 4 weeks (~4 weeks = `2.4 × 10^6` sec).
- **Politeness:** Respect every domain's `robots.txt` rules and never hammer a single website with rapid concurrent requests.
- **Extensibility:** Cleanly plug in HTML parsers, PDF extractors, duplicate detectors, and spam filters.
- **Robustness:** Survive infinite calendar traps, malformed HTML, slow servers, and worker crashes without losing crawl state.

| Metric | Formula | Estimate |
|---|---|---|
| **Average Crawl Rate** | `15B pages ÷ 2.4 × 10^6 s` | **~6,200 pages/sec** (Peak ~12K/s) |
| **Ingress Bandwidth** | `6,200 × 100 KB` avg HTML | **~620 MB/sec (~5 Gbps)** |
| **Monthly Storage** | `15B × 100 KB` | **~1.5 PB** (compressed ~400 TB) |
| **URL Seen Set (Bloom Filter)** | `15B URLs × ~10 bits` | **~19 GB RAM** (fits on 1–2 servers!) |

## 2. Core Pipeline Components

1. **URL Frontier (The Brain):** Not a single naive FIFO queue! It splits into **two layers**:
   - **Front Queues (Priority):** Rank URLs by PageRank, news freshness, and update frequency so breaking news gets crawled before stale archives.
   - **Back Queues (Politeness):** One dedicated queue per target host (`nytimes.com`, `wikipedia.org`) paired with a host-to-last-crawl timestamp heap—guaranteeing at most 1 request every `N` seconds per domain!
2. **HTML Downloader & Local DNS Resolver:** Standard OS DNS lookups (`50–200 ms`) quickly choke a 6,000 QPS crawler. Run a dedicated **local asynchronous DNS cache** updated in the background so host-to-IP resolution stays `< 1 ms`.
3. **Content Parser & Document Deduplication:** Strip scripts/styles, validate HTML, extract outbound `<a href>` links, and compute a **SimHash / 64-bit content fingerprint** so mirror sites and near-duplicate pages (differing only by a timestamp or ad banner) aren't stored twice.
4. **URL Seen Filter (Bloom Filter + Disk Hash):** Before pushing newly extracted URLs back into the Frontier, test them against an in-memory **Bloom Filter** (zero false negatives, ~1% tunable false positive rate) to eliminate 99% of duplicate URLs in `O(1)` without disk I/O.

## 3. Surviving Real-World Crawler Traps

| Trap / Failure Mode | What Goes Wrong | Production Mitigation |
|---|---|---|
| **Spider Traps** | Dynamically generated infinite URLs (`/calendar/2099/12/31/...` or recursive query params) | Cap max URL length (`2048 chars`), max directory depth, and per-domain page budget |
| **Server Overload / IP Ban** | Accidentally DDoSing small blogs | Strictly enforce `robots.txt` `Crawl-delay`, exponential backoff on `429/503`, identify honestly via `User-Agent` |
| **Worker Crash Mid-Crawl** | Losing millions of queued Frontier URLs | Persist Frontier queues to RocksDB/disk checkpoints every few minutes |
| **Dynamic SPA Pages** | Content rendered exclusively via client-side JavaScript | Route JS-heavy domains selectively to a separate headless Chromium rendering pool (costly, so never default for static HTML) |

> **Why Breadth-First Search (BFS) Wins:** Depth-First Search (DFS) plunges straight into infinite spider traps on one domain and hammers one host mercilessly. Prioritized BFS across thousands of hosts simultaneously maximizes politeness and coverage.
