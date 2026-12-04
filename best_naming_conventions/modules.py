"""
PEP 8 Naming Conventions - Modules with Type Hints

PEP 8 recommends that modules use lowercase letters with words separated by
underscores (snake_case). Module names should be short and descriptive.

Type hints within modules are encouraged by PEP 484 and improve code clarity,
especially for larger codebases with multiple modules.
"""

# Standard library module imports
import os
import sys
import json
import math
import datetime
from typing import Any, Dict, List, Optional


# Third-party module imports (if installed)
# import numpy as np
# import pandas as pd

# Local application/module imports with type hints
from constants import PI, MAX_CONNECTIONS
from variables import user_name, total_price
from functions import calculate_area, calculate_total


# Module-level type-annotated variables and constants
# These should follow UPPER_CASE convention when they are constants
PI_VALUE: float = 3.14159265359
MAX_CONNECTIONS_VAR: int = 100

# Type-annotated module-level variables
_default_timeout: int = 30
_debug_mode: bool = False


# Module dunder variables with type hints
# __all__ defines what gets imported with "from module import *"
__all__: List[str] = ["calculate_area", "calculate_total", "get_user_count"]

# Type-annotated special attributes
VERSION: str = "1.0.0"
AUTHOR: str = "Developer Name"
DESCRIPTION: str = "PEP 8 naming conventions"


# Avoid using module names that clash with standard library
# e.g., don't create a file named "regex.py" or "email.py"


# Example of a well-named module structure with type hints:
# - database.py - database-related functions with type-annotated queries
#   Functions: query_users() -> List[Dict[str, Any]]
# - utils.py - utility functions with type-annotated helpers
#   Functions: format_date(date: str) -> str
# - models.py - data models with type-annotated classes
#   Classes: User model with typed attributes
# - views.py - user interface logic with type-annotated render functions


# Module with typed function examples
def calculate_sum(numbers: List[float]) -> float:
    """Calculate the sum of a list of numbers.

    Args:
        numbers: List of float values to sum

    Returns:
        Total sum as float
    """
    return sum(numbers)


def get_current_date() -> str:
    """Get the current date as a formatted string."""
    return datetime.date.today().isoformat()


def is_module_loaded(module_name: str) -> bool:
    """Check if a module is already loaded.

    Args:
        module_name: Name of the module to check

    Returns:
        True if module is in sys.modules, False otherwise
    """
    return module_name in sys.modules


# Type-annotated dictionary for module configuration
module_config: Dict[str, Any] = {
    "debug": _debug_mode,
    "timeout": _default_timeout,
    "version": VERSION,
}


# Type-annotated list of exported symbols
exported_symbols: List[str] = [
    "calculate_sum",
    "get_current_date",
    "is_module_loaded",
]


# Best practices for module naming with type hints:
# 1. Use lowercase with underscores for module file names
# 2. Add type hints to function signatures and return types
# 3. Use type annotations for module-level variables and constants
# 4. Use __all__ to explicitly export symbols
# 5. Document module purpose with a docstring as the first statement
# 6. Avoid: camelCase, PascalCase, or mixed case module names
# 7. Use descriptive but concise names (e.g., "database" not "db_module")


# Example of typed module usage
if __name__ == "__main__":
    # Use typed functions from this module
    numbers: List[float] = [1.5, 2.5, 3.5]
    total: float = calculate_sum(numbers)
    print(f"Sum: {total}")

    current_date: str = get_current_date()
    print(f"Current date: {current_date}")

    # Check if os module is loaded
    os_loaded: bool = is_module_loaded("os")
    print(f"os module loaded: {os_loaded}")
