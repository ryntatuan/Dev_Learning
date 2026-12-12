# Module 02: Core Syntax, Conditionals & Loops

## Data Types & Arithmetic Operators

Python dynamically binds variables to integers (`int`), floating-point numbers (`float`), strings (`str`), and booleans (`bool`):

```python
a, b = 17, 5
print("Add:", a + b)
print("True division:", a / b)     # 3.4
print("Floor division:", a // b)   # 3
print("Modulo:", a % b)            # 2
print("Power:", 2 ** 10)           # 1024
```

## Formatted Strings (`print` & f-strings)

Modern Python uses **f-strings** (`f"..."`) for clean, high-performance output formatting:

```python
course = "Applied Python"
score = 96.456
print(f"Course: {course} | Score: {score:.2f}%")
```

## Conditionals & `==` vs `is`

Understanding the difference between value equality (`==`) and object identity (`is`) prevents subtle bugs:

- `==` checks whether **two objects have the same value**.
- `is` checks whether **two variables point to the exact same object in memory** (`id(a) == id(b)`).

```python
x = [1, 2, 3]
y = [1, 2, 3]
z = x

print("x == y:", x == y)   # True (same values)
print("x is y:", x is y)   # False (different list objects)
print("x is z:", x is z)   # True (same reference)
```

> Always use `is None` or `is not None` when testing for `None`, and use `==` for comparing numbers or strings!

## Loops & Pythonic Syntax

Python provides `for` loops over sequences/ranges, `while` loops, nested loops, and concise ternary expressions:

```python
# Classic nested loop vs concise Pythonic comprehension
grid = [(r, c) for r in range(1, 3) for c in range(1, 3)]
print("Coordinates:", grid)

# Zigzag wave preview (module homework pattern)
height = 4
for row in range(height):
    line = "".join("*" if (col + row) % (height - 1) == 0 else " " for col in range(13))
    print(line)
```

## Exercises

### Exercise: Level 1

1. Write a function `compare_identity(a, b)` that prints whether `a == b` and `a is b` for two lists with identical elements.
2. Print a multiplication table from `1` to `5` using nested `for` loops.
3. Build a `zigzag(rows, cols)` string generator that renders `*` along diagonals without external libraries.
