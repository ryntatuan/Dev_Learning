# Module 04: Collections: List, Tuple, Set, Dict & Copy

## List, Stack & Queue Operations

Python `list` is an ordered mutable array that natively works as a **LIFO Stack** (`append()` / `pop()`):

```python
stack = []
for item in [10, 20, 30]:
    stack.append(item)

print("Stack:", stack)
print("Popped:", stack.pop(), "Remaining:", stack)
```

> Use `collections.deque` for $O(1)$ FIFO queue `popleft()`, because `list.pop(0)` shifts all items in $O(n)$.

## Tuple & Extracting Unique Frequencies

Tuples are **immutable** ordered sequences ideal for fixed pairs like `(value, count)` frequency summaries:

```python
fruits = ["Juice", "Tomato", "Potatoes", "Banana", "Tomato", "Banana"]
counts = {}
for f in fruits:
    counts[f] = counts.get(f, 0) + 1

result = list(counts.items())
print("Frequencies:", result)
```

## Sets & Mathematical Set Operations

A `set` guarantees unique elements with $O(1)$ lookup and expressive operators: `|` (union), `&` (intersection), `-` (difference), `^` (symmetric difference):

```python
skill_a = {"Python", "SQL", "Git"}
skill_b = {"SQL", "Docker", "Flask"}

print("Union:", skill_a | skill_b)
print("Common:", skill_a & skill_b)
print("Only in A:", skill_a - skill_b)
```

## Dictionaries & Caesar / ROT-13 Cipher

Dictionaries map hashable keys to values—perfect for fast substitution ciphers like **ROT-13** (rotating each A–Z / a–z letter by 13 places):

```python
def rot13(text):
    out = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - ord("a") + 13) % 26 + ord("a")))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - ord("A") + 13) % 26 + ord("A")))
        else:
            out.append(ch)
    return "".join(out)

secret = rot13("I love you")
print("Encoded:", secret, "| Decoded:", rot13(secret))
```

## Shallow Copy vs Deep Copy

Assigning `b = a` copies only the reference. `copy.copy(a)` copies the outer container (sharing nested lists), whereas `copy.deepcopy(a)` clones every nested level:

```python
import copy

list1 = [1, 2, [4, 5]]
shallow = copy.copy(list1)
deep = copy.deepcopy(list1)

list1[2][0] = 999
print("Original:", list1)
print("Shallow affected:", shallow)
print("Deep untouched:", deep)
```

## Exercises

### Exercise: Level 1

1. Given a list of fruits with duplicates, return a list of `(item, count)` tuples preserving first-seen order.
2. Implement `rot13(text)` so calling `rot13(rot13(s))` always restores the original string.
3. Given `[9, 3, 2, 5, 6, 8, 11]`, split and sort into `([numbers <= 5], [numbers > 5])`.
