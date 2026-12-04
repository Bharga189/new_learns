"""
PEP 8 Naming Conventions - Classes with Type Hints

PEP 8 recommends that classes use the CapWords convention (also known as
PascalCase). Each word in the class name starts with an uppercase letter,
with no underscores between words.

Type hints for class attributes and methods are encouraged by PEP 484 and
improve code clarity, especially for larger codebases.
"""

from __future__ import annotations  # Python 3.7+ forward refs


# Basic class definitions with type-annotated attributes
class Student:
    """Represents a student in a course."""

    def __init__(self, name: str, student_id: int) -> None:
        self.name: str = name
        self.student_id: int = student_id

    def get_name(self) -> str:
        """Get the student's name."""
        return self.name

    def get_id(self) -> int:
        """Get the student's ID."""
        return self.student_id


# Class with methods and type-annotated return types
class Circle:
    """A circle with a radius attribute."""

    def __init__(self, radius: float) -> None:
        self.radius: float = radius

    def area(self) -> float:
        """Calculate the area of the circle."""
        return 3.14159 * self.radius ** 2

    def circumference(self) -> float:
        """Calculate the circumference of the circle."""
        return 2 * 3.14159 * self.radius


# Class inheritance with type-annotated overrides
class Animal:
    """Base class for animals."""

    def __init__(self, name: str) -> None:
        self.name: str = name

    def make_sound(self) -> None:
        """Make a sound (to be overridden by subclasses)."""
        pass


class Dog(Animal):
    """A dog that can bark."""

    def __init__(self, name: str, breed: str) -> None:
        super().__init__(name)
        self.breed: str = breed

    def bark(self) -> str:
        """Return the dog's bark sound."""
        return f"{self.name} says woof!"

    def make_sound(self) -> None:
        """Override parent method to bark."""
        print(self.bark())


# Class with class attributes and type hints
class Config:
    """Configuration settings."""

    DEFAULT_TIMEOUT: int = 30
    MAX_RETRIES: int = 3
    DEBUG: bool = False

    # Class method with type-annotated cls parameter
    @classmethod
    def is_debug(cls) -> bool:
        """Check if debug mode is enabled."""
        return cls.DEBUG

    # Static method with type hints
    @staticmethod
    def get_default_timeout() -> int:
        """Get the default timeout value."""
        return Config.DEFAULT_TIMEOUT


# Class with properties and type hints
class Rectangle:
    """A rectangle with width and height."""

    def __init__(self, width: float, height: float) -> None:
        self._width: float = width
        self._height: float = height

    @property
    def width(self) -> float:
        """Get the width of the rectangle."""
        return self._width

    @width.setter
    def width(self, value: float) -> None:
        """Set the width of the rectangle."""
        if value > 0:
            self._width = value
        else:
            raise ValueError("Width must be positive")

    @property
    def height(self) -> float:
        """Get the height of the rectangle."""
        return self._height

    @height.setter
    def height(self, value: float) -> None:
        """Set the height of the rectangle."""
        if value > 0:
            self._height = value
        else:
            raise ValueError("Height must be positive")

    @property
    def area(self) -> float:
        """Calculate and return the area."""
        return self._width * self._height

    @property
    def perimeter(self) -> float:
        """Calculate and return the perimeter."""
        return 2 * (self._width + self._height)


# Class with type-annotated dunder methods
class Book:
    """A book with title and author."""

    def __init__(self, title: str, author: str) -> None:
        self.title: str = title
        self.author: str = author

    def __str__(self) -> str:
        """Return string representation of the book."""
        return f"{self.title} by {self.author}"

    def __repr__(self) -> str:
        """Return official string representation."""
        return f"Book(title='{self.title}', author='{self.author}')"

    def __eq__(self, other: object) -> bool:
        """Check equality with another Book instance."""
        if not isinstance(other, Book):
            return False
        return self.title == other.title and self.author == other.author



# Class with generic type hints (using typing module)
from typing import TypeVar, Generic, List



T = TypeVar('T')

class Box(Generic[T]):
    """A generic box that can hold any type of item."""

    def __init__(self, item: T) -> None:
        self.item: T = item

    def get_item(self) -> T:
        """Get the item from the box."""
        return self.item


# Class with class variable type hint
class Counter:
    """A counter class with a class-level variable."""

    count: int = 0  # Class variable with type hint

    def __init__(self) -> None:
        Counter.count += 1

    @classmethod
    def reset_count(cls) -> None:
        """Reset the class-level counter."""
        cls.count = 0


# Type-annotated special methods
from typing import Generic, TypeVar


class Node(Generic[T]):
    """A node in a linked list."""

    def __init__(self, value: T, next: 'Node[T] | None' = None) -> None:
        self.value: T = value
        self.next: 'Node[T] | None' = next


# Best practices for class naming with type hints:
# 1. Use CapWords (PascalCase) for class names
# 2. Add type hints to __init__ parameters and self attributes
# 3. Use -> return type annotations for methods
# 4. Use @property for computed attributes
# 5. Use @classmethod and @staticmethod appropriately
# 6. Implement __str__, __repr__, __eq__ with type-annotated return types
# 7. Use Generic[T] for reusable class structures
# 8. Avoid: using PascalCase for function/variable names


# Example usage with type hints
if __name__ == "__main__":
    # Create instances with type-annotated variables
    student: Student = Student("Alice", 12345)
    print(f"Student: {student.get_name()}, ID: {student.get_id()}")

    circle: Circle = Circle(5.0)
    print(f"Circle area: {circle.area()}")
    print(f"Circle circumference: {circle.circumference()}")

    rect: Rectangle = Rectangle(4.0, 6.0)
    print(f"Rectangle area: {rect.area}")
    print(f"Rectangle perimeter: {rect.perimeter}")

    book: Book = Book("Python Crash Course", "Eric Matthes")
    print(f"Book: {book}")
    print(f"Book repr: {repr(book)}")

    box: Box[int] = Box(42)
    print(f"Box contains: {box.get_item()}")
