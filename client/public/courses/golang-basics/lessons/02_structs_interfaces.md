# Structs, Methods & Implicit Interfaces

## Defining Structs and Value/Pointer Receivers

Go favors composition over inheritance using `struct` types and receiver methods:

```go
type Learner struct {
    Name string
    XP   int
}

func (l *Learner) AddXP(points int) {
    l.XP += points
}
```

## Implicit Interface Satisfaction

In Go, a type satisfies an interface automatically just by implementing its methods—no `implements` keyword needed:

```go
type Scorable interface {
    Score() int
}
```
