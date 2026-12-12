# Module 10: Data Visualization with Matplotlib

## Plotting 2D Curves with Matplotlib

**Matplotlib** (`matplotlib.pyplot`) is Python's foundational plotting library for publication-quality 2D and 3D charts:

```python
# Run locally after: pip install matplotlib numpy
import numpy as np
import matplotlib.pyplot as plt

x = np.linspace(0, 2 * np.pi, 100)
plt.plot(x, np.sin(x), label="sin(x)")
plt.plot(x, np.cos(x), "--", label="cos(x)")
plt.title("Trigonometric Waves")
plt.xlabel("Angle (rad)")
plt.legend()
plt.grid(True)
plt.show()
```

## 3D Surfaces, Bar Charts & Pie Charts

Switch chart families seamlessly via `plt.bar`, `plt.pie`, or 3D `Axes3D` projections:

```python
# Bar & Pie comparison (local matplotlib)
import matplotlib.pyplot as plt

langs = ["Python", "JavaScript", "SQL", "TypeScript"]
usage = [35, 30, 20, 15]

plt.bar(langs, usage, color=["#22c55e", "#f7df1e", "#3b82f6", "#06b6d4"])
plt.title("Language Usage (%)")
plt.ylabel("Share")
plt.show()
```

## Preparing Chart Data in Pure Python

Before plotting, data pipelines always aggregate, sort, and normalize percentages cleanly in pure Python:

```python
def to_percentages(counts: dict) -> dict:
    total = sum(counts.values())
    if total == 0:
        return {k: 0.0 for k in counts}
    return {k: round((v / total) * 100, 1) for k, v in counts.items()}

print(to_percentages({"Python": 70, "JS": 60, "SQL": 40, "Git": 30}))
```

## Exercises

### Exercise: Level 1

1. Plot `y = x**2 - 4*x + 3` for `x` in `[-2, 6]` locally using Matplotlib.
2. Write `moving_average(values, window)` in pure Python to smooth time-series points before charting.
3. Build `to_percentages(counts)` to normalize raw survey counts into `%` shares summing to ~100%.
