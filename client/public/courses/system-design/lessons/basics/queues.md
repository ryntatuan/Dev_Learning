# Message Queues & Async Processing

In synchronous architectures, if Service A waits on Service B to resize a video or send an email, a spike or outage in Service B immediately stalls Service A. **Message Queues** decouple producers from consumers via a durable buffer so APIs return quickly (`202 Accepted`) while workers scale independently.

![Asynchronous Message Queue Decoupling](images/sd-queues-async.svg)

## 1. Why Decouple with Queues?

1. **Load Leveling (Traffic Spikes):** Flash sales or viral posts may generate 50,000 events/sec for 30 seconds. A queue absorbs the burst so downstream databases drain work at a steady, safe rate.
2. **Fault Isolation:** If the email provider or transcoding cluster goes down for 10 minutes, messages remain safely persisted in the broker and process automatically once workers recover.
3. **Independent Scaling:** Scale API servers for HTTP concurrency and scale worker pools purely based on **queue lag** (consumer backlog depth).
4. **Fan-Out / Pub-Sub:** One `OrderCreated` event can trigger Billing, Inventory, Analytics, and Notification microservices simultaneously without coupling the Order Service to any of them.

## 2. Queue Brokers vs. Event Streaming Logs

| Feature | Traditional Message Queue (RabbitMQ, AWS SQS) | Distributed Commit Log (Apache Kafka, Redpanda) |
|---|---|---|
| **Message Lifecycle** | Deleted once acknowledged (`ACK`) by a consumer | Persisted on disk by retention policy (e.g., 7 days) |
| **Replayability** | Not replayable after consumption | Consumers can rewind offsets to replay historical events |
| **Ordering Guarantee** | Best-effort (or FIFO queues at lower throughput) | Strict ordering guaranteed **within each partition** |
| **Throughput** | Tens of thousands msg/sec | Millions of msg/sec via sequential disk I/O & zero-copy |
| **Best Fit** | Background job queues, RPC tasks, complex routing | Event sourcing, audit logs, real-time analytics, CDC streams |

## 3. Delivery Guarantees & Idempotency

| Guarantee | What Can Happen | Implementation Requirement |
|---|---|---|
| **At-Most-Once** | Fire-and-forget; messages may be lost, never duplicated | Acceptable for non-critical telemetry/metrics |
| **At-Least-Once** | Broker retries until consumer `ACK`s; **duplicates WILL happen** | Industry default — requires **idempotent consumers** |
| **Exactly-Once** | End-to-end illusion via idempotent writes + transactional outbox | Expensive; still built on at-least-once transport + deduplication |

> **Golden Production Rule:** Always design consumers to be **idempotent**. Store an `event_id` (idempotency key) in a unique DB constraint or Redis set so processing the same payment or notification message twice produces the exact same outcome.

## 4. Handling Failures: Retries, Backoff & Dead-Letter Queues (DLQ)

- **Visibility Timeout:** When a worker pulls a message, the broker hides it for `T` seconds. If the worker crashes before sending `ACK`, the message becomes visible again for another worker.
- **Exponential Backoff + Jitter:** Retry transient errors after `2s → 4s → 8s → 16s` with random jitter so failing workers don't DDoS a recovering database.
- **Dead-Letter Queue (DLQ):** After `N` failed attempts (e.g., malformed JSON poison pill), move the message to a DLQ, fire an alert, and keep healthy messages flowing without head-of-line blocking.
