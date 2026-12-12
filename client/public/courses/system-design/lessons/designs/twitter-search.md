# Design Twitter Search (Inverted Index)

## System Architecture Overview

![Design Twitter Search (Inverted Index) diagram 1](images/twitter-search-overview.png)
![Design Twitter Search (Inverted Index) diagram 2](images/twitter-search-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Index ~400M daily tweets in real time so newly posted tweets become searchable within seconds.
- Return top recent/relevant tweets matching multi-word AND/OR search queries.

### Non-Functional Requirements
- Search query P99 latency < 100 ms across billions of indexed documents.
- High availability over strict strong consistency.

## Back-of-the-Envelope Estimation

400M tweets/day * ~100 bytes text -> ~40 GB/day raw text, plus inverted index postings requiring distributed RAM across ~100+ index servers.

## Core API & Data Model

`searchTweets(query, sort_by, cursor)` distributed via an **Aggregator** node to shard workers.

## High-Level Design & Scaling Bottlenecks

Partition the **Distributed Inverted Index** by `TweetID` (or time window) rather than by word so multi-word queries hit every shard in parallel without giant cross-shard posting intersections, using Scatter-Gather **Aggregator Servers** to merge, rank by recency + engagement, and paginate results.
