"""
PEP 8 Naming Conventions - Comprehensive Example with Type Hints

This file demonstrates all major PEP 8 naming conventions in one place,
showing how constants, variables, functions, classes, and modules
should be named according to the Python style guide, with type hints.
"""

from __future__ import annotations
from typing import Dict, List, Optional, Tuple, Union


# ============================================================
# Module-Level Constants with Type Hints (UPPER_CASE)
# ==========================================================
PI: float = 3.14159265359
E: float = 2.71828182846
SPEED_OF_LIGHT: float = 299792458  # meters per second
GRAVITY: float = 9.80665  # m/s^2 on Earth

# Type-annotated constants with units
DISTANCE_UNIT: str = "meters"
TIME_UNIT: str = "seconds"
MASS_UNIT: str = "kilograms"


# ============================================================
# Module-Level Variables with Type Hints (lowercase_with_underscores)
# ==========================================================
default_timeout: int = 30
debug_mode: bool = False
max_retries: int = 3


# ============================================================
# Functions with Type Hints (lowercase_with_underscores)
# ==========================================================
def calculate_area(radius: float) -> float:
    """Calculate the area of a circle given its radius."""
    return PI * radius ** 2


def format_name(first_name: str, last_name: str) -> str:
    """Format a full name from first and last names."""
    return f"{first_name} {last_name}"


def is_even(number: int) -> bool:
    """Check if a number is even."""
    return number % 2 == 0


def calculate_total(price: float, tax_rate: float = 0.1) -> float:
    """Calculate total price including tax.

    Args:
        price: The base price
        tax_rate: The tax rate as a decimal (default 10%)

    Returns:
        Total price including tax
    """
    return price + (price * tax_rate)


# ============================================================
# Classes with Type Hints (CapWords / PascalCase)
# ==========================================================
class Circle:
    """A circle with a radius attribute."""

    def __init__(self, radius: float) -> None:
        self.radius: float = radius

    def area(self) -> float:
        """Calculate the area of the circle."""
        return PI * self.radius ** 2

    def circumference(self) -> float:
        """Calculate the circumference of the circle."""
        return 2 * PI * self.radius


class Rectangle:
    """A rectangle with width and height."""

    def __init__(self, width: float, height: float) -> None:
        self.width: float = width
        self.height: float = height

    def area(self) -> float:
        """Calculate the area of the rectangle."""
        return self.width * self.height

    def perimeter(self) -> float:
        """Calculate the perimeter of the rectangle."""
        return 2 * (self.width + self.height)


# Exception Classes with type hints (CapWords, often end with "Error")
class ValueTooLargeError(Exception):
    """Exception raised when a value exceeds the maximum allowed."""
    pass


class ConfigurationError(Exception):
    """Exception raised for configuration-related errors."""
    pass


# ============================================================
# Variables with Type Hints and Prefixes (conventions)
# ==========================================================
# Leading underscore: internal use (not enforced)
_internal_var: int = 42

# Double leading underscore: name mangling for classes
__class_var: int = 99

# Double trailing underscore: "dunder" names, avoid overriding
result_: str = "value"  # Avoids shadowing built-in `result`

# Type-annotated unions
status_code: Union[int, str] = 200  # Can be int or str (HTTP status)


# ============================================================
# Example Usage with Type Hints
# ==========================================================
if __name__ == "__main__":
    # Create a circle and calculate its properties
    circle: Circle = Circle(5)
    print(f"Circle area: {circle.area()}")
    print(f"Circle circumference: {circle.circumference()}")

    # Create a rectangle
    rect: Rectangle = Rectangle(4, 6)
    print(f"Rectangle area: {rect.area()}")
    print(f"Rectangle perimeter: {rect.perimeter()}")

    # Test functions with type-annotated variables
    radius: float = 3.0
    area_result: float = calculate_area(radius)
    print(f"Area of radius 3: {area_result}")

    # Test predicate functions
    number: int = 7
    is_even_result: bool = is_even(number)
    print(f"Is {number} even? {is_even_result}")

    # Test format function
    full_name: str = format_name("John", "Doe")
    print(f"Format name: {full_name}")
