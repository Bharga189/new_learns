"""
PEP 8 Naming Conventions - Functions with Type Hints

PEP 8 recommends that functions use lowercase letters with words separated by
underscores (snake_case). Function names should be lowercase, with words
separated by underscores to improve readability.

Type hints for function parameters and return values are encouraged by PEP 484
and improve code clarity and tooling support.
"""


# Basic function definitions with type hints
def calculate_area(radius: float) -> float:
    """Calculate the area of a circle given its radius."""
    return 3.14159 * radius ** 2


def get_user_count() -> int:
    """Get the number of users."""
    return 42


# Functions with parameters and return type hints
def calculate_total(price: float, tax_rate: float = 0.1) -> float:
    """Calculate total price including tax.

    Args:
        price: The base price
        tax_rate: The tax rate as a decimal (default 10%)

    Returns:
        Total price including tax
    """
    return price + (price * tax_rate)


def send_email(to_address: str, subject: str, body: str) -> None:
    """Send an email to the specified recipient.

    Args:
        to_address: Email address of the recipient
        subject: Email subject line
        body: Email body content
    """
    print(f"Sending email to {to_address}")
    print(f"Subject: {subject}")
    print(body)


# Predicate functions with type hints - start with "is_", "has_", "was_"
def is_valid_email(email: str) -> bool:
    """Check if email format is valid.

    Args:
        email: The email address to validate

    Returns:
        True if email contains '@', False otherwise
    """
    return "@" in email


def has_permission(user: dict[str, list[str]], permission: str) -> bool:
    """Check if user has the specified permission.

    Args:
        user: Dictionary containing user data with 'permissions' key
        permission: The permission to check for

    Returns:
        True if user has the permission, False otherwise
    """
    return permission in user.get("permissions", [])


def was_modified_recently(timestamp: float) -> bool:
    """Check if timestamp is recent (within last hour).

    Args:
        timestamp: Unix timestamp to check

    Returns:
        True if timestamp is within the last 3600 seconds
    """
    import time
    return timestamp > (time.time() - 3600)


# Functions returning multiple values with type hints
def get_min_max(numbers: list[float]) -> tuple[float, float]:
    """Return minimum and maximum from a list.

    Args:
        numbers: List of numeric values

    Returns:
        Tuple containing (minimum, maximum)
    """
    return (min(numbers), max(numbers))


# Variable-length argument functions with type hints
def greet(name: str, *names: str) -> None:
    """Greet one or more people.

    Args:
        name: The first name to greet
        *names: Additional names to greet
    """
    print(f"Hello, {name}!")
    for extra_name in names:
        print(f"Hello, {extra_name}!")


# Keyword-only arguments with type hints
def mark_attendance(student: str, *, status: str = "present") -> None:
    """Mark student attendance with keyword-only status.

    Args:
        student: Name of the student
        status: Attendance status (default: "present")
    """
    print(f"{student}: {status}")


# Functions with optional parameters and default values
def power(base: float, exponent: int = 2) -> float:
    """Calculate base raised to the power of exponent.

    Args:
        base: The base number
        exponent: The exponent (default: 2)

    Returns:
        base raised to the power of exponent
    """
    return base ** exponent


# Type-annotated recursive function
def factorial(n: int) -> int:
    """Calculate factorial of a number recursively.

    Args:
        n: The number to calculate factorial for

    Returns:
        n! (factorial of n)
    """
    if n <= 1:
        return 1
    return n * factorial(n - 1)


# Type-annotated lambda functions
from typing import Callable

multiply: Callable[[float, float], float] = lambda x, y: x * y


# Type-annotated higher-order function
def apply_operation(
    operation: Callable[[int], int],
    value: int
) -> int:
    """Apply a function to a value.

    Args:
        operation: Function to apply
        value: The value to operate on

    Returns:
        Result of applying operation to value
    """
    return operation(value)


# Example usage with type hints
if __name__ == "__main__":
    # Test functions with type-annotated variables
    radius: float = 5.0
    area: float = calculate_area(radius)
    print(f"Area: {area}")

    price: float = 100.0
    tax: float = 0.15
    total: float = calculate_total(price, tax)
    print(f"Total: {total}")

    email: str = "test@example.com"
    valid: bool = is_valid_email(email)
    print(f"Email valid: {valid}")
