# Module 12: Networking & Asynchronous Twisted

## TCP/IP Sockets & Client-Server Model

Network applications exchange byte streams over TCP/UDP ports. Python's standard `socket` module provides low-level sockets, while event-driven frameworks handle thousands of concurrent connections on a single thread.

## Event-Driven Networking with Twisted

**Twisted** uses **Factories**, **Protocols**, and a central **Reactor** event loop. Notice how cleanly an `EchoProtocol` handles incoming data without blocking other clients:

```python
# Install locally: pip install twisted
from twisted.internet import protocol, reactor

class EchoProtocol(protocol.Protocol):
    def dataReceived(self, data: bytes):
        text = data.decode("utf-8").strip()
        if text.lower() == "quit":
            self.transport.write(b"Goodbye!\n")
            self.transport.loseConnection()
        else:
            self.transport.write(f"ECHO: {text}\n".encode("utf-8"))

class EchoFactory(protocol.Factory):
    def buildProtocol(self, addr):
        return EchoProtocol()

# reactor.listenTCP(8000, EchoFactory())
# reactor.run()
```

## Designing Protocol Framing in Pure Python

Test message parsing and command routing logic independently from live sockets so protocol bugs stay easy to unit-test:

```python
def handle_echo_message(msg: str) -> tuple[bool, str]:
    clean = msg.strip()
    if clean.lower() == "quit":
        return False, "DISCONNECT"
    return True, f"ECHO: {clean}"

print(handle_echo_message("  hello world  "))
print(handle_echo_message("QUIT"))
```

## Exercises

### Exercise: Level 1

1. Write `parse_http_status_line(line)` splitting `"HTTP/1.1 200 OK"` into `("HTTP/1.1", 200, "OK")`.
2. Extend `handle_echo_message(msg)` so empty messages return `"ERR: EMPTY"` while valid text is echoed uppercase.
3. Run a local Twisted `EchoServer` + `EchoClient` pair on `localhost:8000` handling the `quit` command cleanly.
