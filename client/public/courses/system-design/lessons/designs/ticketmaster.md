# Design Ticketmaster (Concurrency & Seat Booking)

## System Architecture Overview

![Design Ticketmaster (Concurrency & Seat Booking) diagram 1](images/ticketmaster-overview.png)

## Functional & Non-Functional Requirements

### Functional Requirements
- Browse events, stadiums, and real-time seat maps with available seats.
- Hold selected seats temporarily (~5 minutes) during checkout and prevent double-booking.

### Non-Functional Requirements
- ACID transactional guarantees & strict isolation on seat reservation under massive flash-sale spikes.
- Fair queuing and rate limiting for blockbuster ticket drops.

## Back-of-the-Envelope Estimation

Popular concerts attract millions of concurrent browsers for ~50K seats, turning seat-lock endpoints into extreme contention hotspots.

## Core API & Data Model

`getSeatMap(show_id)`, `holdSeats(user_id, show_id, seat_ids[])`, `confirmBooking(reservation_id, payment_token)`.

## High-Level Design & Scaling Bottlenecks

Combine a **Waiting Queue / Virtual Lobby** to smooth flash traffic with an **Active Reservations Service** backed by **Redis Distributed Locks / TTL Keys** (5-min temporary seat holds) and an **ACID SQL Database** (`SERIALIZABLE` / pessimistic row locking `SELECT ... FOR UPDATE`) to finalize confirmed tickets.
