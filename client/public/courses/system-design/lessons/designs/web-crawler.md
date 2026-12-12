# Design a Distributed Web Crawler

## System Architecture Overview

![Design a Distributed Web Crawler diagram 1](images/web-crawler-overview.png)
![Design a Distributed Web Crawler diagram 2](images/web-crawler-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Start from seed URLs, fetch HTML pages, extract new links, and recursively index the web.
- Respect `robots.txt`, politeness crawl delays per host, and avoid duplicate/infinite spider traps.

### Non-Functional Requirements
- Scale horizontally to crawl billions of pages per month (~15B pages/4 weeks).
- Extensibility so modular pipelines (content parsing, spam filter, duplicate hash check) plug in cleanly.

## Back-of-the-Envelope Estimation

15B pages * 100 KB avg HTML = 1.5 PB storage per full crawl cycle (~6,000 pages/s sustained fetch rate).

## Core API & Data Model

Internal pipeline stages: **URL Frontier** (Priority + Politeness queues) -> **HTML Fetcher & DNS Resolver** -> **Content Seen? (SimHash/Checksum)** -> **URL Extractor & Seen Bloom Filter** -> Document Store.

## High-Level Design & Scaling Bottlenecks

Split the **URL Frontier** into *Front Queues* (crawl priority) and *Back Queues* (one host per queue enforced by a host-mapping router) so workers never hammer one domain concurrently. Check document checksums and URL membership using memory-efficient **Bloom Filters**.
