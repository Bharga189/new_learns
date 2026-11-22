# Java 12+: Switch Expressions and Pattern Matching

## Overview
Switch statements have been upgraded in Java 12 (as preview) and Java 14 (as permanent) to **switch expressions**, which return a value and avoid the fall‑through pitfalls of traditional `switch`. Subsequent releases added **pattern matching** for `instanceof` and inside switch cases, making code more concise and type‑safe.

## Key Concepts
- **Traditional switch**: uses `break` to prevent fall‑through; does not return a value.
- **Switch expression**: uses `->` (yield) or `case` blocks with `yield`; must be exhaustive (when using `switch` as expression on Java 18+ with `switch` as expression and `yield`).
- **Pattern matching in switch**: `case Pattern p:` where `p` is a local variable of the matched type.
- **`yield` keyword**: returns a value from a switch expression (or a labelled block).
- **Sealed types / preview work with switch**: the compiler can verify exhaustive when the switch covers all permitted subtypes.

## Code Example – Switch expression returning a value

```java
import java.util.DayOfWeek;

public class SwitchExpressionDemo {
    public static void main(String[] args) {
        DayOfWeek day = DayOfWeek.MONDAY;

        // Switch expression returns a String; no break needed
        String kind = switch (day) {
            case MONDAY, FRIDAY -> "Start of the week";
            case SATURDAY, SUNDAY -> "Weekend";
            default -> "Mid‑week";
        };

        System.out.println("Today is " + day + " – " + kind);
        // Output: Today is MONDAY – Start of the week
    }
}
```

## Code Example – Switch with pattern matching (Java 16+)

```java
import java.util.List;

public class SwitchPatternDemo {
    static int sumLengths(List<String> words) {
        int total = 0;
        for (String w : words) {
            // Switch case with pattern matching: if w starts with a digit, treat length differently
            switch (w) {
                case String s -> total += s.length();               // generic case
                case String s when s.length() > 10 -> total += s.length() * 2; // conditional pattern
                default -> {} // no‑op
            }
        }
        return total;
    }

    public static void main(String[] args) {
        List<String> words = List.of("hello", "12345678901", "world");
        System.out.println(sumLengths(words)); // 5 + 11*2 + 5 = 27
    }
}
```

## Code Example – Exhaustive switch over sealed hierarchy

```java
// Sealed interface (Java 17+)
public sealed interface Shape permits Circle, Rectangle {}

final class Circle implements Shape {
    double radius;
    Circle(double r) { this.radius = r; }
}
final class Rectangle implements Shape {
    double width, height;
    Rectangle(double w, double h) { this.width = w; this.height = h; }
}

public class SealedSwitchDemo {
    static double area(Shape s) {
        return switch (s) {
            case Circle(double r) -> Math.PI * r * r;
            case Rectangle(double w, double h) -> w * h;
            // No default needed if all permits are covered; otherwise compile‑error if non‑exhaustive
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

## Explanation
- **Switch expression**: The `->` arrow replaces `:` and the block can end with `yield value;`. The whole `switch` evaluates to the returned type. This eliminates the need for `break` and avoids accidental fall‑through.
- **Pattern matching**: `case String s:` binds the value to `s` only when the selector expression matches the pattern. You can add guards: `case String s when s.length() > 5:`.
- **Sealed types**: Restricting which classes can implement an interface/enable the compiler to know the exact set of permits, making switch exhaustive checking possible.
- **Yield**: In a switch expression, `yield` returns a value to the surrounding scope. In a traditional switch block, `yield` can also be used (since Java 12) to break out and return a value.

## Related Tips
- Prefer switch expressions over traditional switch when you need a value; it’s more readable and less error‑prone.
- Use pattern matching (`instanceof` with variable declaration) inside switch cases to avoid boilerplate casts.
- When working with sealed hierarchies, let the compiler enforce exhaustiveness; add a `default` only if you truly expect future permits.
- Remember that switch expressions require the switch variable to be **effectively final** (which is always true for the switch expression variable).

---
*File: `java-12-switch-expressions-and-pattern-matching.md`*