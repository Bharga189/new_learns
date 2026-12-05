# Visitor Pattern
![Visitor animated diagram](images/diagram.jpg)

**Intent:** Represent an operation to be performed on the elements of an object structure. Visitor lets you define a new operation without changing the classes of the elements on which it operates.

**Problem:**
- You have a structure of diverse objects (e.g., abstract syntax tree, shape collection) and want to perform many different operations on them (e.g., calculate area, accept visitor).
- Adding a new operation would require modifying all element classes, violating Open/Closed.

**Solution:**
- **Visitor** interface declares a visit method for each concrete element type.
- **ConcreteVisitor** implements the visits and contains the operation logic.
- **Element** interface declares an `accept(Visitor)` method.
- **ConcreteElement** implementations call `visitor.visit(this)`.
- The client creates a visitor and iterates the structure, calling `accept` on each element.

**Java Example (shape area calculation and print):**

```java
// Element interface
public interface Shape {
    void accept(Visitor visitor);
}

// Concrete elements
public class Circle implements Shape {
    private double radius;
    public Circle(double r) { radius = r; }
    public double getRadius() { return radius; }
    @Override
    public void accept(Visitor visitor) { visitor.visitCircle(this); }
}
public class Square implements Shape {
    private double side;
    public Square(double s) { side = s; }
    public double getSide() { return side; }
    @Override
    public void accept(Visitor visitor) { visitor.visitSquare(this); }
}

// Visitor interface
public interface Visitor {
    void visitCircle(Circle c);
    void visitSquare(Square s);
}

// Concrete visitor: calculate area
public class AreaCalculator implements Visitor {
    private double totalArea = 0;
    @Override
    public void visitCircle(Circle c) {
        totalArea += Math.PI * c.getRadius() * c.getRadius();
        System.out.println("Circle area calculated: " + (Math.PI * c.getRadius() * c.getRadius()));
    }
    @Override
    public void visitSquare(Square s) {
        totalArea += s.getSide() * s.getSide();
        System.out.println("Square area calculated: " + (s.getSide() * s.getSide()));
    }
    public double getTotalArea() { return totalArea; }
}

// Concrete visitor: print description
public class ShapePrinter implements Visitor {
    @Override
    public void visitCircle(Circle c) {
        System.out.println("Circle with radius " + c.getRadius());
    }
    @Override
    public void visitSquare(Square s) {
        System.out.println("Square with side " + s.getSide());
    }
}

// Client code
java.util.List<Shape> shapes = java.util.List.of(
        new Circle(5), new Square(4), new Circle(3));

Visitor calculator = new AreaCalculator();
Visitor printer = new ShapePrinter();

for (Shape s : shapes) {
    s.accept(calculator);
    s.accept(printer);
}
System.out.println("Total area: " + ((AreaCalculator)calculator).getTotalArea());
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Shape {
        +accept(Visitor)
    }
    class Circle {
        +accept(Visitor)
    }
    class Square {
        +accept(Visitor)
    }
    class Visitor {
        +visitCircle(Circle)
        +visitSquare(Square)
    }
    class AreaCalculator {
        +visitCircle(Circle)
        +visitSquare(Square)
    }
    class ShapePrinter {
        +visitCircle(Circle)
        +visitSquare(Square)
    }
    Shape <|-- Circle : implements
    Shape <|-- Square : implements
    Visitor <|-- AreaCalculator : implements
    Visitor <|-- ShapePrinter : implements
    Circle --> Visitor : calls accept
    Square --> Visitor : calls accept
```

**Pros:**
- **Open/Closed** – you can add new operations (new visitors) without modifying element classes.
- **Centralizes logic** – each operation lives in its own visitor class.
- **Can traverse complex structures** – visitors can recursively visit sub‑elements.

**Cons:**
- **Visitor interface must know all concrete types** – adding a new element type requires updating the visitor interface and all concrete visitors.
- **Broken encapsulation** – visitors often need access to private fields, so elements may expose getters.
- **Complex when hierarchy changes frequently** – each change ripples to the visitor interface.

**When to use:**
- When you have a stable object structure but many varying operations.
- When you want to avoid polluting element classes with operations that don't belong there.
- When the set of element types is known and unlikely to change often.
