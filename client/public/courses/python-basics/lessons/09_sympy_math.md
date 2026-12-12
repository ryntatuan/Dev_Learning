# Module 09: Symbolic Mathematics with SymPy

## Polynomial Simplification & Symbolic Expressions

**SymPy** computes exact symbolic algebra instead of floating-point approximations. Define symbols explicitly with `sp.Symbol` or `sp.symbols`:

```python
import sympy as sp

x, y = sp.symbols("x y")
expr = (x + y) ** 3
print("Expanded:", sp.expand(expr))
print("Factored:", sp.factor(x ** 2 - 5 * x + 6))
```

## Solving Linear & Quadratic Equations

`sp.solve()` solves algebraic equations and systems symbolically, returning exact roots (including fractions and radicals):

```python
import sympy as sp

x, y = sp.symbols("x y")
print("Quadratic roots:", sp.solve(x ** 2 - 5 * x + 6, x))
print("System solution:", sp.solve([2 * x + y - 5, x - y - 1], (x, y)))
```

## Derivatives, Integrals & Matrices

Compute symbolic calculus (`diff`, `integrate`) and linear algebra (`sp.Matrix`) cleanly:

```python
import sympy as sp

x = sp.Symbol("x")
f = x ** 3 + 3 * x ** 2 - 2 * x + 7
print("Derivative f'(x):", sp.diff(f, x))
print("Indefinite integral:", sp.integrate(f, x))
print("Definite integral [0, 2]:", sp.integrate(f, (x, 0, 2)))

M = sp.Matrix([[1, 2], [3, 4]])
print("Determinant:", M.det(), "Inverse:\n", M.inv())
```

## Exercises

### Exercise: Level 1

1. Expand and simplify `(2*x - 3)**2 + (x + 1)*(x - 1)` using pure Python polynomial coefficients `[a, b, c]` or SymPy locally.
2. Write a pure-Python helper `poly_derivative(coeffs)` where `[7, -2, 3, 1]` ($7 - 2x + 3x^2 + x^3$) returns `[-2, 6, 3]`.
3. Write `mat_mul_2x2(A, B)` to multiply two `2x2` matrices cleanly without external dependencies.
