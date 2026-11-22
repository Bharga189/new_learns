# Java 14+: Records – Concise Transparent Carriers for Data

## Overview
**Records** are a final, immutable type designed to model simple aggregates of data. Introduced as a preview in Java 14 and standardized in Java 16, they drastically reduce boilerplate for classes whose primary purpose is to hold data (often called POJOs/DTOs). The compiler auto‑generates `public final` fields, a constructor, `equals()`, `hashCode()`, and `toString()`.

## Key Concepts
- **Declaration syntax**: `record TypeName(param1 type1, param2 type2, ...) {}`.
- **Immutability**: Components are `public final`; the record cannot be subclassed (it is `final`).
- **Auto‑generated components**:
  - `public record ComponentType componentName()` for each parameter.
  - `public record ComponentType componentName()` accessors.
  - `public RecordName(Object … componentValues)` constructor.
  - `public boolean equals(Object o)` – structural equality (compares components).
  - `public int hashCode()` – based on components.
  - `public String toString()` – one‑line representation: `RecordName@hash[comp1, comp2]`.
- **Can add custom methods, constructors, and fields** (but cannot add new public fields).
- **Pattern matching with `instanceof`** works seamlessly: `if (r instanceof RecordName(int a, String b)) { ... }`.

## Code Example – Minimal record

```java
// Define a record for a 2‑D point
public record Point(int x, int y) {}

public class RecordsDemo {
    public static void main(String[] args) {
        // Instantiation is compact
        Point p = new Point(3, 7);

        // Access components directly (they are final public fields)
        System.out.println("x = " + p.x());   // 3
        System.out.println("y = " + p.y());   // 7

        // toString() automatically generated
        System.out.println(p);                // Point[x=3, y=7]

        // equals / hashCode based on components
        Point p2 = new Point(3, 7);
        System.out.println(p.equals(p2));     // true
        System.out.println(p.hashCode() == p2.hashCode()); // true
    }
}
```

## Code Example – Custom constructor and additional method

```java
public record Order(String id, String customer, double amount) {
    // Custom constructor that validates the amount
    public Order {
        if (amount < 0) throw new IllegalArgumentException("Amount must be non‑negative");
    }

    // Additional method not related to components
    public boolean isHighValue() {
        return amount > 1000;
    }
}

public class OrderDemo {
    public static void main(String[] args) {
        Order o1 = new Order("O001", "Alice", 1200.0);
        Order o2 = new Order("O001", "Alice", 1200.0);

        System.out.println(o1);                // Order[id=O001, customer=Alice, amount=1200.0]
        System.out.println(o1.isHighValue()); // true
        System.out.println(o1.equals(o2));     // true (components match)
        try {
            new Order("O003", "Bob", -50);    // IllegalArgumentException
        } catch (IllegalArgumentException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

## Code Example – Pattern matching with records (Java 16+)

```java
public class PatternMatchingDemo {
    public static void describe(Object obj) {
        if (obj instanceof Point p) {
            // p is a local variable of type Point, effectively final
            System.out.printf("Point at (%d,%d)%n", p.x(), p.y());
        } else {
            System.out.println("Not a Point");
        }
    }

    public static void main(String[] args) {
        describe(new Point(2, 5)); // Point at (2,5)
        describe("hello");        // Not a Point
    }
}
```

## Explanation
- The record `record Point(int x, int y)` creates an immutable class where `x` and `y` are publicly accessible via `p.x()` and `p.y()` (the parentheses are part of the accessor name, not a method call with arguments).
- The compiler generates a **canonical constructor** that assigns the components; you may supply an explicit constructor with validation logic, as shown.
- `equals` and `hashCode` are **structural**: two records are equal if all their components are equal.
- Records are **final**, so they cannot be subclassed; inheritance is replaced by composition or aggregation.
- Pattern matching (`instanceof Point p`) lets you declare a variable of the record type directly in the `if` test, avoiding a separate cast.

## Related Tips
- Use records for DTOs, command objects, API response shapes, and any domain entity whose state does not change after creation.
- If you need behavior beyond data carriage (business logic, invariants), consider adding methods inside the record body, as demonstrated.
- Records work well with `Stream.map`, `Optional`, and pattern matching, making pipelines concise.
- Beware of serialization libraries (Jackson, Gson) – they may need explicit configuration to handle the generated constructor and accessors.

---
*File: `java-14-records.md`*