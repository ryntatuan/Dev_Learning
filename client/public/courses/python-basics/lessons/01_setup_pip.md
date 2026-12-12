# Module 01: Python Setup & PIP Packages

## Installing Python 3 Across OS Environments

Python runs natively across **Linux**, **macOS**, and **Windows** with identical syntax. Always verify your Python 3 installation and interpreter version before starting a project:

```bash
python --version    # Windows
python3 --version   # macOS / Linux
```

Inside the browser playground (or any local script), inspect runtime details directly with the `sys` standard library module:

```python
import sys
import platform

print("Python version:", sys.version.split()[0])
print("Platform:", platform.system())
```

## PIP: Python Package Index & Virtual Environments

`pip` installs community packages from [PyPI](https://pypi.org/) (such as `sympy`, `matplotlib`, `scrapy`, and `flask`):

```bash
# Create & activate an isolated virtual environment
python3 -m venv .venv
source .venv/bin/activate   # macOS/Linux
.venv\Scripts\activate      # Windows

# Install, list, and freeze dependencies
pip install flask sympy matplotlib
pip list
pip freeze > requirements.txt
```

## Your First Interactive Python Program

Unlike compiled C/Java programs, Python executes top-to-bottom immediately without boilerplate `main` classes:

```python
def welcome_learner(name, track="Python 3"):
    return f"Welcome {name}! Ready to build real-world {track} apps."

print(welcome_learner("Developer"))
```

## Exercises

### Exercise: Level 1

1. Run a snippet using `import sys` and `import math` to print Python's version and `math.pi` rounded to 4 decimal places.
2. Create a local virtual environment (`.venv`) on your machine, install one package (`requests` or `sympy`), and export `requirements.txt`.
3. Write a function `describe_env(name, os_name)` returning `"<name> running on <os_name>"`.
