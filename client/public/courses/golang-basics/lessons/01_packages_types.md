# Packages, Variables & Zero Values

## Go Program Entry Point

Every executable Go program lives in `package main` and starts from `func main()`:

```go
package main

import "fmt"

func main() {
    name := "Gopher"
    var level int // Zero value is 0
    fmt.Printf("Hello %s (level=%d)\n", name, level)
}
```

## Exported Names & Zero Values

- Identifiers starting with an **Uppercase** letter (like `fmt.Println`) are exported outside their package.
- Uninitialized variables always take predictable **zero values** (`0` for numbers, `""` for strings, `false` for booleans, `nil` for pointers/slices/maps).

> Open the official [Go Playground](https://go.dev/play/) to run Go snippets directly when practicing locally!
