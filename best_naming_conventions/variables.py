"""
PEP 8 Naming Conventions - Variables with Type Hints

PEP 8 recommends that variables use lowercase letters with words separated by
underscores (snake_case). This is the most common convention for Python.

Type hints are encouraged to clarify variable types, especially for complex
data structures.
"""

# Basic variable types with type hints
user_name: str = "Alice"
employee_id: int = 12345
is_active: bool = True
total_price: float = 99.99

# Multi-word variables using snake_case with type hints
first_name: str = "Bob"
last_name: str = "Smith"
date_of_birth: str = "1990-01-01"
home_address: str = "123 Main St"

# Counter and loop variables with type hints
item_count: int = 0
max_iterations: int = 100
current_index: int = 0

# Boolean flags with type hints
should_save: bool = False
do_reset: bool = True
is_valid: bool | None = None  # Union type for optional boolean

# Type-annotated collections
item_list: list[int] = [1, 2, 3, 4, 5]
user_dict: dict[str, int] = {"alice": 1, "bob": 2}
coordinates: tuple[float, float] = (3.5, 2.8)

# Type-annotated sets
unique_ids: set[int] = {1, 2, 3, 4, 5}

# Type-annotated frozenset
immutable_set: frozenset[int] = frozenset([1, 2, 3])

# Avoid single-character variable names except for loop counters
total: int = 0
count: int = 0  # Initialize to 0, can be updated later

# Type-annotated private variables (convention, not enforced)
_private_var: int = 42  # "internal use" indicator
__double_underscore: int = 99  # Name mangling for classes

# Type-annotated constants at module level
MAX_CONNECTIONS_VAR: int = 100  # Upper case with underscore for constants


# Type-annotated simple variables (initialized with literal values)
test_result: int = 42
test_status: str = "active"


# Type-annotated unions
status_code: int | str = 200  # Can be int or str (HTTP status)
flags: dict[str, bool | int] = {"flag1": True, "flag2": 1}


# Best practices for variable naming with type hints:
# 1. Let type hints clarify types, but don't over-annotate simple cases
# 2. Use meaningful names that describe the data, not the type
# 3. Use type inference when possible; add hints where clarity is needed
# 4. Consistent naming makes type hints more useful
# 5. Avoid Hungarian notation (prefixing variable names with type)


# Example of type narrowing with boolean flags
def process_data(flags: dict[str, bool]) -> None:
    """Process data based on flag settings."""
    if flags.get("debug", False):
        print("Debug mode enabled")
    if flags.get("verbose", False):
        print("Verbose output enabled")


# Example of type-annotated optional variables
optional_value: int | None = None
optional_value = 42  # Can be reassigned to an int


# Example of type-annotated constants with units
CONSTANT_PI: float = 3.14159
CONSTANT_E: float = 2.71828

# Type-annotated runtime constants
RUNTIME_CONSTANT: int = 100  # runtime constant shouldn't change
