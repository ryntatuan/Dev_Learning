# Module 14: Relational Databases & PostgreSQL (pgcli)

## PostgreSQL Workflow & `pgcli`

**PostgreSQL** is the industry standard open-source relational database. Tools like **`pgcli`** add auto-completion and syntax highlighting to interactive SQL queries (`SELECT`, `JOIN`, `GROUP BY`) on schemas such as the classic `dvdrental` sample database:

```bash
pip install pgcli
pgcli -h localhost -U postgres -d dvdrental
```

```sql
SELECT c.name AS category, COUNT(fc.film_id) AS film_count
FROM category c
JOIN film_category fc ON c.category_id = fc.category_id
GROUP BY c.name
ORDER BY film_count DESC
LIMIT 5;
```

## Parameterized Queries with `sqlite3` / `psycopg2`

Python ships with `sqlite3` natively in the standard library (including inside Pyodide WASM!). Always pass parameters via placeholders (`?` or `%s`)—**never** string-format user inputs into SQL:

```python
import sqlite3

conn = sqlite3.connect(":memory:")
cur = conn.cursor()
cur.execute("CREATE TABLE films (id INTEGER PRIMARY KEY, title TEXT, rating TEXT, price REAL)")
cur.executemany(
    "INSERT INTO films (title, rating, price) VALUES (?, ?, ?)",
    [("Academy Dinosaur", "PG", 0.99), ("Ace Goldfinger", "G", 4.99), ("Alien Center", "NC-17", 2.99)],
)
cur.execute("SELECT title, price FROM films WHERE price >= ? ORDER BY price DESC", (2.0,))
print("Films >= $2:", cur.fetchall())
conn.close()
```

## Exercises

### Exercise: Level 1

1. Run an in-memory `sqlite3` query grouping films by `rating` and returning `(rating, count)`.
2. Explain why string f-interpolation inside `cur.execute()` opens **SQL Injection** vulnerabilities.
3. Connect locally to PostgreSQL using `pgcli` and query the top 10 customers by total rental spend.
