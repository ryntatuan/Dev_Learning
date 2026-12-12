# Module 06: Functions, Lambdas, Recursion & QuickSort

## Defining Functions, Type Hints & `*args`

Type annotations clarify expected types, while `*args` lets functions accept any number of positional arguments:

```python
def add_int(x: int, y: int) -> int:
    return x + y

def avg(first: float, *rest: float) -> float:
    return (first + sum(rest)) / (1 + len(rest))

print(add_int(10, 20))
print("Average:", avg(1, 2, 3, 4))
```

## Real-World Practice: Interest & Quadratic Equations

Functions frequently return tuples (multiple values) for multi-part calculations:

```python
import math

def calculate_interest(amount: float, rate: float, months: int):
    total = amount
    for _ in range(months):
        total += total * rate
    return round(total, 2), round(total - amount, 2)

def solve_quadratic(a: float, b: float, c: float):
    delta = b ** 2 - 4 * a * c
    if delta > 0:
        return ((-b + math.sqrt(delta)) / (2 * a), (-b - math.sqrt(delta)) / (2 * a))
    if delta == 0:
        return (-b / (2 * a),)
    return ()

print("Bank interest (total, gain):", calculate_interest(1000, 0.01, 10))
print("Roots of x^2 - 5x + 6 = 0:", solve_quadratic(1, -5, 6))
```

## Lambda Functions with `map` & `filter`

`lambda` creates small anonymous single-expression functions commonly passed to `map()`, `filter()`, and `sorted(..., key=...)`:

```python
foo = [2, 18, 9, 22, 17, 24, 8, 12, 27]
odds = list(filter(lambda x: x % 2 == 1, foo))
print("Odds:", odds, "| Odd sum:", sum(odds))
```

## Recursion & Divide-and-Conquer QuickSort

Recursive functions solve problems by reducing them to a smaller base case. **QuickSort** partitions around a pivot in average **$O(n \log n)$** time:

```python
def gcd(a: int, b: int) -> int:
    return a if b == 0 else gcd(b, a % b)

def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = arr[-1]
    left = [x for x in arr[:-1] if x <= pivot]
    right = [x for x in arr[:-1] if x > pivot]
    return quicksort(left) + [pivot] + quicksort(right)

print("GCD(48, 18):", gcd(48, 18))
print("QuickSort:", quicksort([5, 10, 3, 7, 9, 6, 2, 1, 8, 12]))
```

## Exercises

### Exercise: Level 1

1. Write `fibonacci(n)` returning the N-th Fibonacci number ($F(0)=0, F(1)=1, F(6)=8$).
2. Write `remove_consecutive_dups(s)` recursively so `'aabbbcccc'` becomes `'abc'`.
3. Implement `quicksort_inplace(lst, lo, hi)` using the **last element** `lst[hi]` as the pivot.
