# Module 03: Built-in Functions, zip, enumerate & random

## Essential Built-in Functions

Python ships with battery-included helpers like `len()`, `sum()`, `min()`, `max()`, `sorted()`, `any()`, `all()`, and `abs()`:

```python
scores = [78, 92, 85, 64, 99]
print("Count:", len(scores), "Total:", sum(scores))
print("Min/Max:", min(scores), max(scores))
print("All passed (>=60):", all(s >= 60 for s in scores))
print("Sorted desc:", sorted(scores, reverse=True))
```

## Iterating with Index using `enumerate()`

Instead of manual index counters (`for i in range(len(arr))`), `enumerate()` yields `(index, value)` cleanly and supports a custom `start` offset:

```python
x = [1, 5, 7, 3, 8]
for idx, val in enumerate(x):
    print(f"x[{idx}] = {val}")

skills = ("Python", "SQL", "Flask")
print("As dict:", dict(enumerate(skills, start=1)))
```

## Pairing Sequences with `zip()`

`zip()` pairs elements across multiple iterables into tuples until the shortest sequence finishes:

```python
names = ["An", "Binh", "Chi"]
scores = [88, 95, 91]

board = list(zip(names, scores))
print("Paired:", board)

# Reverse second list before zipping
pairs_rev = list(zip([1, 2, 3, 4], reversed(["a", "b", "c", "d"])))
print("Reverse paired:", pairs_rev)
```

## Generating Random Selections with `random`

Use `random.randint`, `random.choice`, and `random.sample` (without replacement!) for simulations, games, or picking balanced squads like a **1-4-4-2** football lineup:

```python
import random

gks = ["Ter Stegen", "Bravo"]
defs = ["Alba", "Pique", "Mascherano", "Alves", "Vermaelen", "Mathieu"]
mids = ["Busquets", "Iniesta", "Rakitic", "Turan", "Rafinha"]
fwds = ["Messi", "Suarez", "Neymar", "Munir"]

lineup = {
    "GK": random.sample(gks, 1),
    "DEF": random.sample(defs, 4),
    "MID": random.sample(mids, 4),
    "FWD": random.sample(fwds, 2),
}
print("1-4-4-2 Lineup:", lineup)
```

## Exercises

### Exercise: Level 1

1. Given `x = [1, 5, 7, 3, 8]`, use `enumerate()` to format every item as `"x[i] = val"`.
2. Write `pair_with_reverse(l1, l2)` that zips `l1` with `l2` reversed, returning a list of tuples.
3. Build a 1-4-4-2 team picker ensuring zero duplicate players and exactly 1 goalkeeper using `random.sample()`.
