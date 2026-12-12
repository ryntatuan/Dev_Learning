# Functions, Type Hints & Error Handling

## Defining Functions with Type Hints

Optional type hints document intent without blocking runtime flexibility:

```python
def calculate_discount(price: float, percent: float = 10.0) -> float:
    return round(price * (1 - percent / 100), 2)

print(calculate_discount(200))
```

## Handling Exceptions Safely

Use `try / except` around risky operations instead of silent failures:

```python
def safe_divide(a: float, b: float):
    try:
        return a / b
    except ZeroDivisionError:
        return None

print(safe_divide(10, 2), safe_divide(10, 0))
```
