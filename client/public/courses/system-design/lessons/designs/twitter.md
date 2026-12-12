# Design Twitter (Microblogging & Fan-Out)

## System Architecture Overview

![Design Twitter (Microblogging & Fan-Out) diagram 1](images/twitter-overview.png)
![Design Twitter (Microblogging & Fan-Out) diagram 2](images/twitter-detail.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Post short tweets (text + optional image/video), favorite/retweet, and follow users.
- Generate personalized Home Timeline showing recent posts from followed accounts.

### Non-Functional Requirements
- Extremely read-heavy (~100K+ timeline reads/s vs ~5K writes/s).
- Eventual consistency is acceptable (a new tweet appearing in 2–5 seconds is fine) in exchange for ultra-fast timeline loads.

## Back-of-the-Envelope Estimation

300M DAU, ~200M new tweets/day, 30B timeline reads/day. Tweets stored on SSD + aggressive in-memory Redis timeline cache (holding top 800 tweet IDs per active user).

## Core API & Data Model

`postTweet(user_id, text, media_ids[])`, `getHomeTimeline(user_id, max_id)`, `follow(user_id, followee_id)`.

## High-Level Design & Scaling Bottlenecks

**Hybrid Fan-Out**: When a regular user posts, Fan-Out workers push the `TweetID` into followers Redis timeline lists (fan-out-on-write). For celebrities with millions of followers, skip pushing to every follower—fetch celebrity tweets at read time and merge with the user cache (fan-out-on-read) to eliminate hot-key write storms.
