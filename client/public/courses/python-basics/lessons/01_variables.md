# Variables, Types & F-Strings

## Dynamic Typing in Python

Python binds names to objects dynamically—no explicit type declaration is required.

```python
course_name = "Python Fundamentals"
lesson_count = 3
completion_rate = 98.5
is_active = True

print(type(course_name), type(lesson_count), type(completion_rate), type(is_active))
```

## Clean String Formatting with f-strings

Use f-strings (`f"..."`) for readable, fast interpolation and expressions:

```python
user = "Minh"
xp = 240
print(f"{user} currently has {xp} XP (next rank in {300 - xp} XP)")
```

## Exercises

Write a greeting formatter and numeric converter in the Challenge tab!
