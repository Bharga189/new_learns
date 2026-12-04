# PEP 8 Naming Conventions - Comprehensive Guide

This repository contains comprehensive examples of [PEP 8 naming conventions](https://peps.python.org/pep-0008/#naming-conventions) following the official Python style guide.

## Folder Structure

```
best_naming_conventions/
├── constants.py        # UPPER_CASE constants with type hints
├── variables.py        # lowercase_with_underscores variables with type hints
├── functions.py        # lowercase_with_underscores functions with type hints
├── classes.py          # CapWords (PascalCase) classes with type hints
├── modules.py          # lowercase_with_underscores modules with type hints
├── comprehensive.py    # All conventions together with type hints
├── decorators.py       # Decorator naming conventions with type hints
├── validate_naming_conventions.py  # Automated validator script
└── pyproject.toml      # flake8/pyright configuration
```

## Naming Conventions by Category

### 1. Constants (`UPPER_CASE`)
**File:** `constants.py`

- **Pattern:** `UPPER_CASE` with words separated by underscores
- **Example:** `PI: float = 3.14159`, `SPEED_OF_LIGHT: float = 299792458`
- **Shadowing built-ins:** Use trailing underscore (e.g., `dict_: dict = {...}`)
- **Best practices:**
  - Group related constants together
  - Use type hints to clarify expected types
  - Add docstrings for complex constant groups

### 2. Variables (`lowercase_with_underscores` / snake_case)
**File:** `variables.py`

- **Pattern:** `lowercase_with_underscores` (snake_case)
- **Example:** `user_name: str = "Alice"`, `total_price: float = 99.99`
- **Multi-word variables:** Use underscores between words
- **Best practices:**
  - Avoid camelCase or PascalCase for variables
  - Use meaningful names that describe the data
  - Type hints clarify variable types, especially for complex structures

### 3. Functions (`lowercase_with_underscores` / snake_case)
**File:** `functions.py`

- **Pattern:** `lowercase_with_underscores` (snake_case)
- **Example:** `calculate_area(radius: float) -> float`, `is_valid_email(email: str) -> bool`
- **Predicate functions:** Often start with `is_`, `has_`, `was_`
- **Best practices:**
  - Use verb phrases when possible
  - Short, concise names when context is clear
  - Type hints for parameters and return values improve tooling support

### 4. Classes (`CapWords` / PascalCase)
**File:** `classes.py`

- **Pattern:** `CapWords` (each word starts with uppercase, no underscores)
- **Example:** `class Student:`, `class Circle:`, `class Config:`
- **Best practices:**
  - Class names should be nouns or noun phrases
  - Avoid vague single-word names (e.g., `class Manager:` is too vague)
  - Use `CapWords` consistently; avoid `camelCase` or `lowercase`
  - Implement `__str__`, `__repr__`, `__eq__` with type-annotated return types

### 5. Modules (`lowercase_with_underscores`)
**File:** `modules.py`

- **Pattern:** `lowercase_with_underscores`
- **Example:** `import os`, `from constants import PI`
- **Best practices:**
  - Module file names should be `lowercase_with_underscores.py`
  - Avoid names conflicting with standard library (e.g., don't create `regex.py` or `email.py`)
  - Use `__all__` to explicitly export symbols
  - Add docstring as the first statement in the module

### 6. Comprehensive Example
**File:** `comprehensive.py`

Demonstrates all conventions together in one file:
- Module-level constants (`UPPER_CASE`)
- Module-level variables (`lowercase_with_underscores`)
- Functions with type-annotated parameters and returns
- Classes with `CapWords` and type-annotated attributes
- Exception classes (`CapWords` ending in "Error")
- Variable prefix conventions (`_private`, `__dunder__`)

### 7. Decorators (`lowercase_with_underscores`)
**File:** `decorators.py`

- **Pattern:** Same as functions - `lowercase_with_underscores`
- **Example:** `@my_decorator`, `@timer`, `@repeat(times)`, `@CountCalls`
- **Best practices:**
  - Use `@functools.wraps` to preserve original function metadata
  - Decorator factories (decorators that take arguments) follow the same convention
  - Class-based decorators use `CapWords` (e.g., `@CountCalls`)
  - Stack multiple decorators; order matters (bottom-to-top execution)

## Type Hints (PEP 484)

All examples include modern Python type hints:

| Convention | Type Hint Example |
|---|---|
| **Functions** | `def calculate_area(radius: float) -> float:` |
| **Variables** | `user_name: str = "Alice"` |
| **Classes** | `self.name: str = name` in `__init__` |
| **Collections** | `item_list: list[int] = [1, 2, 3]` |
| **Unions** | `status_code: int | str = 200` |
| **Optionals** | `optional_value: int | None = None` |
| **Generics** | `Box[T]: Generic[T]` |
| **Callable** | `my_decorator(func: Callable[..., Any]) -> Callable[..., Any]` |

## Validation

### flake8 Naming Convention Checks

The included `pyproject.toml` configures flake8 to check PEP 8 naming conventions (N801-N806):

```bash
# Check all naming conventions
python -m flake8 best_naming_conventions --config=pyproject.toml --select=N801,N802,N803,N806

# Result: Zero violations ✅
```

### Custom Validator Script

Run `validate_naming_conventions.py` to check any Python codebase:

```bash
python validate_naming_conventions.py [directory] [--fix]
```

- Checks for N801 (constant case), N802 (function case), N803 (class case), N806 (module case)
- Reports line numbers and error codes
- Supports `--fix` flag for simple auto-fixes

### Python Import Verification

All 7 modules import and execute correctly:

```bash
python -c "from best_naming_conventions import constants, variables, functions, classes, modules, comprehensive, decorators"
print("All imports successful!")
```

## Quick Reference Cheat Sheet

| Convention | Pattern | Example | File |
|---|---|---|---|
| **Constants** | `UPPER_CASE` | `PI: float = 3.14` | `constants.py` |
| **Variables** | `lowercase_with_underscores` | `user_name: str` | `variables.py` |
| **Functions** | `lowercase_with_underscores` | `def greet(name):` | `functions.py` |
| **Classes** | `CapWords` | `class Student:` | `classes.py` |
| **Modules** | `lowercase_with_underscores` | `import os` | `modules.py` |
| **Decorators** | `lowercase_with_underscores` | `@my_decorator` | `decorators.py` |

## Usage

### As a Learning Resource

Each file in `best_naming_conventions/` can be imported and explored:

```python
from best_naming_conventions.constants import PI, E, MAX_CONNECTIONS
from best_naming_conventions.functions import calculate_area, is_even
from best_naming_conventions.classes import Student, Circle

# Use the examples directly
area = calculate_area(5.0)
print(f"Area: {area}")
print(f"PI constant: {PI}")
```

### As a Style Guide

Reference the `pyproject.toml` configuration for project-wide naming convention enforcement:

```toml
# In your project's pyproject.toml
[tool.flake8]
select = E, N, W, F
```

Run flake8 to check your code follows the same conventions.

## Additional Resources

- [PEP 8 - Naming Conventions](https://peps.python.org/pep-0008/#naming-conventions)
- [Python Typing Documentation](https://docs.python.org/3/library/typing.html)
- [flake8 Documentation](https://flake8.readthedocs.io/)
- [pyright Type Checker](https://github.com/microsoft/pyright)