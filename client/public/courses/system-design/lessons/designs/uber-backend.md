# Design Uber Backend (Ride Matching)

## System Architecture Overview

![Design Uber Backend (Ride Matching) diagram 1](images/uber-backend-overview.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Drivers stream live GPS locations every 3–5 seconds.
- Riders request rides, view nearby available drivers, receive ETA/fare estimates, and get matched in real time.

### Non-Functional Requirements
- Ultra-high write frequency for driver location updates (~1M+ active drivers / 4s = 250K+ GPS writes/s).
- Sub-second dispatch matching without double-booking a driver.

## Back-of-the-Envelope Estimation

500K–1M active drivers sending `(driver_id, lat, lon)` every 4s (~250K QPS writes) updated strictly in memory—historical trip logs flush to persistent storage.

## Core API & Data Model

Driver WebSocket updates -> **Driver Location Trie (QuadTree/S2 Cells)**; Rider request -> **QuadTree Aggregator** -> **Dispatch Service** locks driver and notifies via Push/WebSocket.

## High-Level Design & Scaling Bottlenecks

Maintain a fast in-memory **QuadTree / Google S2 Cell Index** updated dynamically via **Driver Location Hash Table**. When a rider requests a trip, query nearby active drivers in adjacent S2 cells, rank by road ETA, lock a candidate driver atomically in **Trip State Store**, and stream live location back over WebSockets.
