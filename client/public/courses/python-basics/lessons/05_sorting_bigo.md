# Module 05: Sorting Algorithms & Complexity

## Bubble Sort

**Bubble Sort** repeatedly compares adjacent elements and swaps out-of-order pairs so larger values "bubble" toward the end:

```python
def bubble_sort(nums):
    arr = list(nums)
    n = len(arr)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr

print(bubble_sort([64, 34, 25, 12, 22, 11, 90]))
```

## Selection Sort

**Selection Sort** scans the unsorted slice to find the minimum index `i_min` and performs at most **one swap per outer pass**:

```python
def selection_sort(nums):
    arr = list(nums)
    for i in range(len(arr) - 1):
        i_min = i
        for j in range(i + 1, len(arr)):
            if arr[j] < arr[i_min]:
                i_min = j
        arr[i], arr[i_min] = arr[i_min], arr[i]
    return arr

print(selection_sort([29, 10, 14, 37, 13]))
```

## Insertion Sort

**Insertion Sort** shifts larger sorted elements right to insert each new element into its proper position—very fast on nearly sorted lists ($O(n)$ best case):

```python
def insertion_sort(nums):
    arr = list(nums)
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
    return arr

print(insertion_sort([12, 11, 13, 5, 6]))
```

## Big-O Complexity & Cython Speedups

- Bubble, Selection, and Insertion Sort all run in **$O(n^2)$** worst-case time because of nested loops.
- Python's built-in `sorted()` uses **Timsort**, achieving **$O(n \log n)$** in C.
- For CPU-heavy numeric loops, compiling Python with **Cython** (`*.pyx` with typed `cdef int`) eliminates dynamic boxing overhead for C-level speeds.

## Exercises

### Exercise: Level 1

1. Implement `selection_sort_desc(nums)` to sort a list from **largest to smallest**.
2. Generate 20 random integers and benchmark `bubble_sort` vs Python's built-in `sorted()` using `time.perf_counter()`.
3. Write `first_n_primes(n)` returning the first 100 prime numbers.
