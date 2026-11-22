# Java 17: Sealed Classes and Hierarchies

## Overview
**Sealed classes** (introduced as a preview in Java 15, standardized in Java 17) restrict which other classes or interfaces may **extend** or **implement** them. This enables the compiler to know the exhaustive set of subtypes, which is valuable for pattern matching, `switch` exhaustiveness checks, and API design.

## Key Concepts
- **`sealed` modifier** on a class/interface: `public sealed class Shape permits Circle, Rectangle;`
- **`permits` clause**: lists the *explicitly allowed* subclasses/implementors. Any other attempt to `extends`/`implements` will be a compile‑time error.
- **Non‑sealed permits** (Java 17): a permitted subclass may itself be sealed or non‑sealed, and may further permit its own subclasses.
- **Exhaustive `switch`**: when a `switch` expression covers a sealed type, the compiler can verify that all permitted subtypes are handled; a `default` branch may be optional.
- **`final` classes** are implicitly sealed (they have no permitted subclasses), but `sealed` gives fine‑grained control.

## Code Example – Simple sealed hierarchy

```java
// Sealed interface (or class) permitting exactly two implementations
public sealed interface Shape permits Circle, Rectangle {}

final class Circle implements Shape {
    double radius;
    Circle(double r) { this.radius = r; }
}

final class Rectangle implements Shape {
    double width, height;
    Rectangle(double w, double h) { this.width = w; this.height = h; }
}

public class SealedDemo {
    // Switch expression is exhaustive because Shape permits only Circle and Rectangle
    static double area(Shape s) {
        return switch (s) {
            case Circle(double r) -> Math.PI * r * r;
            case Rectangle(double w, double h) -> w * h;
            // No 'default' needed; compiler warns if a new permit is added without updating this switch
        };
    }

    public static void main(String[] args) {
        Shape s1 = new Circle(5);
        Shape s2 = new Rectangle(3, 4);
        System.out.println("Circle area: " + area(s1)); // 78.5398...
        System.out.println("Rectangle area: " + area(s2)); // 12.0
    }
}
```

## Code Example – Permitted subclass that is itself sealed

```java
// Top‑level sealed shape
public sealed interface Shape permits Circle, Rectangle {}

final class Circle implements Shape {
    double radius;
    Circle(double r) { this.radius = r; }
}

// Rectangle can be sealed further, limiting its own subtypes
public sealed class Rectangle permits Square {}

final class Square extends Rectangle {
    double side;
    Square(double s) { super(s, s); this.side = s; }
}

public class NestedSealedDemo {
    static double perimeter(Rectangle r) {
        // Because Rectangle permits Square, we must handle Square separately if we want specific logic
        if (r instanceof Square sq) {
            return 4 * sq.side;
        }
        // generic rectangle perimeter
        return 2 * (r.width + r.height);
    }

    public static void main(String[] args) {
        Rectangle rect = new Rectangle(3, 4);
        Square sq = new Square(5);
        System.out.println("Rectangle perimeter: " + perimeter(rect)); // 14
        System.out.println("Square perimeter: " + perimeter(sq));      // 20
    }
}
```

## Code Example – Sealed class with records (compact data carriers)

```java
public sealed interface Shape permits Circle, Rectangle {}

final record Circle(double radius) implements Shape {}   // record is implicitly final

final record Rectangle(double width, double height) implements Shape {} // record implements Shape

public class RecordSealedDemo {
    static double area(Shape s) {
        return switch (s) {
            case Circle(double r) -> Math.PI * r * r;
            case Rectangle(double w, double h) -> w * h;
        };
    }

    public static void main(String[] args) {
        Shape s = new Rectangle(3, 4);
        System.out.println("Area: " + area(s)); // 12.0
    }
}
```

## Explanation
- The `sealed` modifier **centralizes control** over inheritance. API designers can evolve the hierarchy (add new permitted subclasses) without breaking existing switch expressions, because the compiler will flag non‑exhaustive switches.
- **`permits`** lists the *only* classes/interfaces that may *directly* extend/implement the sealed type. Attempting to create `class Ellipse extends Shape` will cause a compile error.
- Permitted subclasses **must be** `final`, `sealed`, or `non-sealed` (if they themselves wish to further restrict). You cannot have an *unrestricted* subclass.
- When a `switch` expression covers a sealed type and **all** permitted subtypes are handled, a `default` branch is technically optional; the compiler will warn if a new permit is added later and the switch is not updated.
- Records (`record`) are **implicitly final**, making them natural heirs to sealed hierarchies; they automatically provide `equals`, `hashCode`, and `toString`.

## Related Tips
- Use sealed classes when you want a **closed hierarchy** (e.g., domain models, UI components, expression trees) and want the compiler to enforce exhaustive handling.
- Combine sealed classes with **pattern matching** (`instanceof Circle(double r)`) for concise, safe code.
- If you anticipate frequent addition of new subtypes, consider whether a sealed hierarchy is still appropriate or if an open design (e.g., service provider framework) is better.
- Remember that **`enum`** types are implicitly sealed; you can use `enum` when the set of values is finite and known at compile time.

---
*File: `java-17-sealed-classes.md`*