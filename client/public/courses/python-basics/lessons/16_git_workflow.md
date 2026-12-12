# Module 16: Source Control & Git Workflow

## Daily Git Workflow for Projects & Homework

Tracking every lesson and exercise folder under **Git** keeps history reversible and portfolio-ready on GitHub, GitLab, or Bitbucket:

```bash
# Initialize & inspect status
git init
git status

# Stage changes cleanly, write Conventional Commits, and push
git add -A
git commit -m "feat: solve sorting and recursion exercises"
git remote add origin https://github.com/<user>/<repo>.git
git push -u origin main
```

## Organizing Repositories Cleanly

- Group assignments chronologically by module (`01_syntax/`, `02_collections/`, `05_sorting/`).
- Add `.gitignore` before your first commit so `.venv/`, `__pycache__/`, `.DS_Store`, and `.env` secrets never leak into Git history.

```gitignore
# Recommended Python .gitignore essentials
__pycache__/
*.py[cod]
.venv/
.env
dist/
```

## Automating Repo Path Validation in Python

Even repository hygiene checks can be scripted cleanly in Python:

```python
IGNORED_PATTERNS = ("__pycache__/", ".venv/", ".env", ".DS_Store")

def should_ignore_path(path: str) -> bool:
    norm = path.replace("\\", "/")
    return any(pat.rstrip("/") in norm.split("/") or norm.endswith(pat.rstrip("/")) for pat in IGNORED_PATTERNS)

for p in ["src/main.py", ".venv/lib/site.py", "src/__pycache__/main.pyc", ".env"]:
    print(f"{p} -> ignore={should_ignore_path(p)}")
```

## Exercises

### Exercise: Level 1

1. Run `git status` and ensure a Python `.gitignore` filters out `.venv/` and `__pycache__/`.
2. Organize your Python homework into structured folders and push one clean commit per module.
3. Write `format_commit_message(kind, scope, subject)` validating allowed types (`feat`, `fix`, `docs`, `test`, `chore`).
