# Client-Server Communication Patterns

Standard HTTP is strictly client-initiated request/response—the browser asks, the server answers, and the exchange ends. Real-time features like chat, live stock tickers, collaborative editors, and Uber GPS tracking require choosing the right transport pattern for latency, directionality, and connection overhead.

![Real-Time Client-Server Communication Protocols](images/sd-client-server-comm.svg)

## 1. Side-by-Side Protocol Comparison

| Pattern | Direction | Underlying Protocol | Latency | Server Resource Cost | Best Use Cases |
|---|---|---|---|---|---|
| **Short Polling** | Client → Server (interval) | Standard HTTP GET | High (avg `interval / 2`) | High wasted QPS on empty responses | Simple background status checks, low-frequency dashboards |
| **Long Polling** | Client → Server (held open) | Standard HTTP GET | Low (instant when event fires) | Moderate (held HTTP threads + reconnect storms) | Legacy browsers, firewall-restricted corporate environments |
| **Server-Sent Events (SSE)** | **Server → Client** (1-way stream) | Single persistent HTTP/1.1 or HTTP/2 stream | Ultra-low | Low (native browser reconnect + `Last-Event-ID`) | LLM token streaming, live news/sports feeds, stock tickers, notifications |
| **WebSockets** | **Bi-directional (Full-Duplex)** | Upgraded TCP (`ws://` / `wss://`) | Ultra-low (`2-byte` frame header) | High (stateful memory per socket + custom heartbeat/reconnect) | Chat apps (Messenger/Slack), multiplayer games, live collaborative docs |
| **WebRTC** | **Peer-to-Peer (P2P)** | UDP / SRTP / ICE | Lowest possible | Minimal media relay (TURN fallback only) | Video/audio calls, screen sharing, low-latency game state |

## 2. Deep Dive: Choosing Between SSE and WebSockets

Many engineers reach for WebSockets by default when **SSE is dramatically simpler**:

- **Pick SSE when** the client only occasionally sends commands (standard `POST /api/...`) while receiving a continuous stream of server updates (AI chat completions, live dashboards, order tracking). SSE works over standard HTTP/2 multiplexing, passes corporate proxies cleanly, and auto-reconnects out of the box via `EventSource`.
- **Pick WebSockets when** *both* client and server emit high-frequency messages continuously (typing indicators, cursor positions, real-time multiplayer inputs, bidirectional voice/chat streams).

> **Interview Trap:** Remember that WebSocket servers are **stateful**! A user connected to `Chat Server 1` cannot receive messages directly from `Chat Server 2` unless you add a shared **Pub/Sub Event Bus** (Redis Pub/Sub or Kafka) + a presence map (`user_id → gateway_server_id`).

## 3. Scaling Millions of Persistent Connections

When holding 1M+ concurrent SSE or WebSocket connections:

1. **Event-Driven I/O (epoll / kqueue):** Use non-blocking runtimes (Go goroutines, Node.js, Netty, Elixir/Erlang) rather than thread-per-connection servers.
2. **OS & File Descriptor Limits:** Raise Linux `ulimit -n` (`fs.file-max`), tune TCP keep-alive timers, and allocate sufficient ephemeral ports if proxying behind L7 load balancers.
3. **Heartbeats & Graceful Draining:** Send periodic ping/pong frames (e.g., every 30s) to detect half-open mobile sockets, and drain connections gradually with jitter during deployments to prevent thundering-herd reconnect storms.
