# Module 15: Web Servers with Flask & SQLAlchemy

## Creating a Minimal Flask API

**Flask** is a lightweight Python WSGI framework for routing HTTP `GET` / `POST` requests cleanly:

```python
# Local: pip install flask flask-sqlalchemy
from flask import Flask, jsonify, request

app = Flask(__name__)
ITEMS = []

@app.route("/api/tasks", methods=["GET"])
def list_tasks():
    return jsonify({"tasks": ITEMS}), 200

@app.route("/api/tasks", methods=["POST"])
def create_task():
    payload = request.get_json(force=True) or {}
    title = str(payload.get("title", "")).strip()
    if not title:
        return jsonify({"error": "title is required"}), 400
    item = {"id": len(ITEMS) + 1, "title": title, "done": False}
    ITEMS.append(item)
    return jsonify(item), 201
```

## Modeling Database Tables with Flask-SQLAlchemy

**SQLAlchemy ORM** maps Python classes to database tables so queries stay clean and safe:

```python
# SQLAlchemy model blueprint
class LearnerModelSpec:
    """Equivalent SQLAlchemy columns: id (PK), email (unique), xp (int)."""
    __tablename__ = "learners"

    def __init__(self, learner_id: int, email: str, xp: int = 0):
        self.id = learner_id
        self.email = email
        self.xp = xp
```

## Input Validation & HTTP Status Codes

Always validate incoming JSON payloads and return accurate HTTP codes (`200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`):

```python
def validate_task_payload(payload: dict) -> tuple[bool, str]:
    if not isinstance(payload, dict):
        return False, "Payload must be JSON object"
    title = str(payload.get("title", "")).strip()
    if len(title) < 3:
        return False, "Title must be at least 3 characters"
    return True, title

print(validate_task_payload({"title": "Learn Flask"}))
print(validate_task_payload({"title": "Hi"}))
```

## Exercises

### Exercise: Level 1

1. Write `validate_task_payload(payload)` ensuring `title` is a non-empty string of at least 3 characters.
2. Design a Flask route `GET /api/tasks/<int:task_id>` returning `404` JSON if not found.
3. Build a local Flask + SQLAlchemy service supporting `POST /users` and `GET /users?min_xp=100`.
