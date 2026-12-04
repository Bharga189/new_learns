"""
PEP 8 Naming Conventions - Constants with Type Hints

PEP 8 recommends that constants be denoted by UPPER_CASE identifiers with
words separated by underscores. Constants are variables whose value is not
intended to be changed.

Note: Some projects use a trailing underscore convention for constant names
that shadow built-in names (e.g., BUILTIN_NAME_).

Type hints are recommended for constants to clarify expected types.
"""

# Mathematical constants
PI: float = 3.14159265359
E: float = 2.71828182846
SPEED_OF_LIGHT: float = 299792458  # m/s

# Physical constants
GRAVITATIONAL_CONSTANT: float = 6.67430e-11  # m^3 kg^-1 s^-2
PLANCK_CONSTANT: float = 6.62607015e-34  # J·s

# Configuration constants
MAX_CONNECTIONS: int = 100
DEFAULT_TIMEOUT: int = 30  # seconds
DEBUG_MODE: bool = True

# Type-annotated constant that shadows a built-in - use trailing underscore
dict_: dict = {"key": "value"}  # Avoid shadowing built-in dict
list_: list = [1, 2, 3]  # Avoid shadowing built-in list
str_: str = "hello"  # Avoid shadowing built-in str
tuple_: tuple = (1, 2, 3)  # Avoid shadowing built-in tuple


# Group related constants with type annotations
class Color:
    """Color constants with type hints."""

    RED: tuple[int, int, int] = (255, 0, 0)
    GREEN: tuple[int, int, int] = (0, 255, 0)
    BLUE: tuple[int, int, int] = (0, 0, 255)
    WHITE: tuple[int, int, int] = (255, 255, 255)
    BLACK: tuple[int, int, int] = (0, 0, 0)


# Constants with units
DISTANCE_UNIT: str = "meters"
TIME_UNIT: str = "seconds"
MASS_UNIT: str = "kilograms"


# Avoid: using lowercase for constants
# Avoid: using mixedCase for constants
# Avoid: using camelCase for constants

# Best practice: Group constants by category
# Best practice: Use type hints to clarify intent
# Best practice: Add docstrings for complex constant groups

