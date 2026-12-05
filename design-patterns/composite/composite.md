# Composite Pattern
![Composite animated diagram](images/diagram.gif)

**Intent:** Compose objects into tree structures to represent part‑whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly.

**Problem:**
- You need to represent hierarchical tree structures (e.g., graphics shapes, organizational charts) where both individual leaves and composite branches should be handled similarly.
- Without a uniform interface, client code must distinguish between leaf and branch, leading to messy conditionals.

**Solution:**
- **Component** interface declares the common interface for both leaf and composite objects.
- **Leaf** implements the component interface directly (no children).
- **Composite** implements the component interface and holds a collection of child Components, delegating operations to them.

**Java Example (graphic tree with shapes):**

```java
// Component interface
public interface Graphic {
    void draw();
    void add(Graphic g);
    void remove(Graphic g);
    Graphic getChild(int i);
    String getName();
}

// Leaf: a simple shape
public class Circle implements Graphic {
    private String name;
    public Circle(String n) { name = n; }
    @Override public void draw() { System.out.println("Drawing circle " + name); }
    @Override public void add(Graphic g) { throw new UnsupportedOperationException("Circle cannot have children"); }
    @Override public void remove(Graphic g) { throw new UnsupportedOperationException("Circle cannot have children"); }
    @Override public Graphic getChild(int i) { return null; }
    @Override public String getName() { return name; }
}

// Composite: a group of shapes
public class Group implements Graphic {
    private final String name;
    private final java.util.List<Graphic> children = new java.util.ArrayList<>();

    public Group(String n) { this.name = n; }
    @Override public void draw() {
        System.out.println("Drawing group " + name);
        for (Graphic g : children) g.draw();
    }
    @Override public void add(Graphic g) { children.add(g); }
    @Override public void remove(Graphic g) { children.remove(g); }
    @Override public Graphic getChild(int i) { return children.get(i); }
    @Override public String getName() { return name; }
}

// Client code
Graphic canvas = new Group("MyCanvas");
Graphic circle = new Circle("RedCircle");
Graphic square = new Square("BlueSquare"); // assume Square implements Graphic similarly
canvas.add(circle);
canvas.add(square);

// Adding a subgroup
Graphic subgroup = new Group("SubGroup");
Graphic innerCircle = new Circle("InnerCircle");
subgroup.add(innerCircle);
canvas.add(subgroup);

canvas.draw(); // draws group, then each child, then subgroup's inner circle
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Graphic {
        <<interface>>
        +draw()
        +add()
        +remove()
        +getChild()
        +getName()
    }
    class Circle {
        +draw()
    }
    class Group {
        -List~Graphic~ children
        +draw()
        +add()
        +remove()
        +getChild()
        +getName()
    }
    Graphic <|-- Circle : implements
    Graphic <|-- Group : implements
    Group --> Graphic : contains
```

**Pros:**
- **Uniform treatment** – clients can ignore the difference between leaf and composite objects.
- **Recursive composition** – you can build deep trees; operations recurse naturally.
- **Simplifies client code** – no need for type checks or branch‑specific handling.

**Cons:**
- **Can inadvertently allow cyclic structures** – if not careful, you may create infinite recursion.
- **Component interface may become bloated** – adding operations that only apply to leaves or only to composites pollutes the other side.
- **Removal/deletion logic** – managing children can be tricky if the structure changes frequently.

**When to use:**
- When you need to represent part‑whole hierarchies of objects.
- When you want clients to treat individual and composite objects uniformly.
- When the structure of object collections may change at runtime (adding/removing children).
