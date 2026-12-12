# Lists, Dictionaries & Comprehensions

## Lists and Slicing

Python lists are ordered, mutable sequences supporting negative indexing and slicing:

```python
nums = [10, 20, 30, 40, 50]
print(nums[1:4])   # [20, 30, 40]
print(nums[-1])    # 50
```

## Dictionaries

Dictionaries store key-value pairs with O(1) average lookup:

```python
profile = {"name": "An", "track": "Backend", "xp": 150}
profile["xp"] += 50
print(profile.get("track"))
```

## List & Dict Comprehensions

Build transformed collections concisely:

```python
squares = [n * n for n in range(1, 6) if n % 2 == 1]
print(squares)  # [1, 9, 25]
```
