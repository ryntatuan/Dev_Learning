# Goroutines, Channels & Concurrency

## Lightweight Concurrency with `go`

Prefixing a function call with `go` spawns a lightweight goroutine managed by the Go runtime scheduler:

```go
package main

import "fmt"

func worker(id int, ch chan<- string) {
    ch <- fmt.Sprintf("worker %d done", id)
}

func main() {
    ch := make(chan string, 2)
    go worker(1, ch)
    go worker(2, ch)
    fmt.Println(<-ch)
    fmt.Println(<-ch)
}
```

## Channels Synchronize Communication

> "Do not communicate by sharing memory; instead, share memory by communicating."
