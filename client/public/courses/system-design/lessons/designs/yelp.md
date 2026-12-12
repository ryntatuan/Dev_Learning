# Design Yelp (Proximity Search)

## System Architecture Overview

![Design Yelp (Proximity Search) diagram 1](images/yelp-overview.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Add/update places with `(lat, lon)` coordinates, reviews, and categories.
- Search nearby businesses within a dynamic radius (e.g., 5 km) quickly.

### Non-Functional Requirements
- Geo-search latency < 100 ms across 500M+ places and 100K+ read QPS.
- High read availability.

## Back-of-the-Envelope Estimation

500M places * ~1 KB metadata = 500 GB. Storing `(place_id, lat, lon)` inside spatial Grid / QuadTree indexes takes < 15 GB RAM and fits cleanly in memory across replicas.

## Core API & Data Model

`searchNearby(lat, lon, radius_km, category_filter)`, `addPlace(name, lat, lon, category)`.

## High-Level Design & Scaling Bottlenecks

Index spatial coordinates using a **QuadTree** (splitting dense urban grids recursively once > 500 places per cell) or **Geohash**. Partition the QuadTree by `PlaceID` or Region across **Read Replicas** behind a **QuadTree Aggregation Server**, keeping spatial structures in RAM with write-ahead persistence in SQL.
