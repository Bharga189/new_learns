"""
PEP 8 Naming Conventions - Decorators with Type Hints

PEP 8 doesn't have specific rules just for decorators, but decorator names
should follow the same function naming convention: lowercase with underscores.

Type hints for decorators improve clarity, especially for decorator factories
and class-based decorators.
"""

from functools import wraps
from typing import Any, Callable, Optional


# Basic decorator with type hints
def my_decorator(func: Callable[..., Any]) -> Callable[..., Any]:
    """A simple decorator that wraps a function.

    Args:
        func: The function to decorate

    Returns:
        Wrapped function with added functionality
    """
    @wraps(func)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        print(f"Calling function: {func.__name__}")
        result: Any = func(*args, **kwargs)
        print(f"Function executed")
        return result
    return wrapper


# Decorator with arguments (decorator factory) with type hints
def repeat(times: int) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    """Decorator factory that repeats function execution N times.

    Args:
        times: Number of times to repeat the function execution

    Returns:
        Decorator that wraps the target function
    """
    def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            for _ in range(times):
                result: Any = func(*args, **kwargs)
            return result
        return wrapper
    return decorator


# Decorator used with @ syntax and type hints
@my_decorator
def greet(name: str) -> str:
    """Greet a person by name.

    Args:
        name: The name to greet

    Returns:
        Greeting string
    """
    return f"Hello, {name}!"


# Another decorator example with type hints
def timer(func: Callable[..., Any]) -> Callable[..., Any]:
    """Decorator that measures and prints execution time.

    Args:
        func: The function to measure

    Returns:
        Wrapped function that prints execution time
    """
    import time

    @wraps(func)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        start: float = time.time()
        result: Any = func(*args, **kwargs)
        end: float = time.time()
        print(f"{func.__name__} executed in {end - start:.4f}s")
        return result
    return wrapper


# Using the timer decorator with type-annotated variables
@timer
def calculate_sum(n: int) -> int:
    """Calculate the sum of numbers from 1 to n.

    Args:
        n: The upper bound of the range

    Returns:
        Sum of numbers from 1 to n
    """
    total: int = 0
    for i in range(1, n + 1):
        total += i
    return total


# Class-based decorator with type hints
class CountCalls:
    """A class-based decorator that counts how many times a function is called.

    Attributes:
        call_count: Number of times the decorated function has been called
    """

    def __init__(self, func: Callable[..., Any]) -> None:
        self.func: Callable[..., Any] = func
        self.call_count: int = 0

    def __call__(self, *args: Any, **kwargs: Any) -> Any:
        """Call the decorated function and increment call counter."""
        self.call_count += 1
        print(f"Function called {self.call_count} times")
        return self.func(*args, **kwargs)


# Using class-based decorator with type-annotated variable
@CountCalls
def say_hello() -> str:
    """Say hello.

    Returns:
        Greeting string
    """
    return "Hello!"


# Decorator that adds validation with type hints
def validate_input(
    expected_type: type
) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    """Decorator factory that validates input type.

    Args:
        expected_type: The expected type of the first argument

    Returns:
        Decorator that validates the input
    """
    def decorator(func: Callable[..., Any]) -> Callable[..., Any]:
        @wraps(func)
        def wrapper(*args: Any, **kwargs: Any) -> Any:
            if args and not isinstance(args[0], expected_type):
                raise TypeError(f"Expected {expected_type.__name__}")
            return func(*args, **kwargs)
        return wrapper
    return decorator


# Using validation decorator with type-annotated function
@validate_input(str)
def process_string(text: str) -> str:
    """Process a string input.

    Args:
        text: The string to process

    Returns:
        Processed string
    """
    return text.upper()


# Decorator with optional parameters and type hints
def optional_decorator(
    func: Optional[Callable[..., Any]] = None,
    *,
    prefix: str = ""
) -> Callable[..., Any]:
    """Decorator that optionally wraps a function with a prefix.

    Args:
        func: The function to decorate (optional for @ syntax)
        prefix: String to prefix the result with

    Returns:
        Wrapped or original function
    """
    if func is None:
        # Return a decorator when used without @ or with arguments
        return lambda f: optional_decorator(f, prefix=prefix)

    @wraps(func)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        result: Any = func(*args, **kwargs)
        return f"{prefix}{result}"
    return wrapper


# Using optional decorator with keyword argument
@optional_decorator(prefix="Result: ")
def get_data() -> str:
    """Get some data.

    Returns:
        Data string
    """
    return "Data here"


# Multiple decorators stacked with type hints
@timer
@my_decorator
def complex_function(data: list[int]) -> int:
    """A complex function with multiple decorators.

    Args:
        data: List of integers to process

    Returns:
        Processed result
    """
    total: int = 0
    for item in data:
        total += item
    return total


# Example usage with type hints
if __name__ == "__main__":
    # Test basic decorator
    result: str = greet("Alice")
    print(f"Greeting: {result}")

    # Test timer decorator
    total: int = calculate_sum(100)
    print(f"Sum 1 to 100: {total}")

    # Test class-based decorator
    hello = say_hello()
    print(f"Say hello: {hello.call_count} calls made")
    print(f"Result: {hello}")

    # Test validation decorator
    processed: str = process_string("hello world")
    print(f"Processed string: {processed}")

    # Test optional decorator
    data: str = get_data()
    print(f"Optional decorator: {data}")

    # Test multiple decorators
    numbers: list[int] = [1, 2, 3, 4, 5]
    complex_result: int = complex_function(numbers)
    print(f"Complex function result: {complex_result}")
