# Module 08: File I/O, Word Counting & Exceptions

## Reading & Writing Files Safely with `with`

Using `with open(..., encoding="utf-8") as f:` guarantees the file descriptor closes automatically even if an error occurs:

```python
# In-memory simulation works identically across local disk or WASM
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("Python makes file processing clean.\nRead and write safely!")

with open("notes.txt", "r", encoding="utf-8") as f:
    print(f.read())
```

## Word Frequency Counter

Splitting normalized lowercase text and aggregating counts turns raw documents into structured frequency tables:

```python
from collections import Counter

lyrics = "Python is fast and Python is clean. Code clean in Python."
cleaned = "".join(ch.lower() if ch.isalnum() or ch.isspace() else " " for ch in lyrics)
freq = Counter(cleaned.split())
print("Top 3 words:", freq.most_common(3))
```

## Exception Handling (`try / except / else / finally`)

Catch **specific exceptions** (like `FileNotFoundError`, `ValueError`, `ZeroDivisionError`) instead of bare `except:` clauses:

```python
def parse_positive_int(raw: str):
    try:
        val = int(raw.strip())
        if val <= 0:
            raise ValueError("Number must be positive")
        return val
    except ValueError as err:
        return f"Invalid input: {err}"

print(parse_positive_int(" 42 "))
print(parse_positive_int("abc"))
```

## Exercises

### Exercise: Level 1

1. Write `word_frequency(text)` returning a dictionary mapping each lowercased word (punctuation stripped) to its count.
2. Build a script using `os.listdir()` and `os.rename()` that standardizes audio filenames into `part01.mp3`, `part02.mp3`, etc.
3. Wrap a user-input quiz generator in `try / except (FileNotFoundError, PermissionError, ValueError)`.
