# Bridge Pattern
![Bridge animated diagram](images/diagram.gif)

**Intent:** Decouple an abstraction from its implementation so that the two can vary independently.

**Problem:**
- You have an abstraction (e.g., a Shape) and various implementation variants (e.g., drawing APIs) that can both change independently.
- Without the pattern, you would need a Cartesian product of classes (Shape×API), leading to class explosion.

**Solution:**
- **Abstraction** class holds a reference to an **Implementor** interface.
- **Implementor** interface defines the implementation operations.
- **ConcreteImplementor** classes provide different implementations.
- The Abstraction can delegate implementation calls to the Implementor, and you can switch implementations at runtime.

**Java Example (shape drawing with different rendering backends):**

```java
// Implementor interface
public interface DrawingApi {
    void drawCircle(double x, double y, double radius);
}

// Concrete implementations
public class RasterApi implements DrawingApi {
    @Override
    public void drawCircle(double x, double y, double radius) {
        System.out.println("Raster: drawing circle at (" + x + "," + y + ") radius=" + radius);
    }
}
public class VectorApi implements DrawingApi {
    @Override
    public void drawCircle(double x, double y, double radius) {
        System.out.println("Vector: drawing circle at (" + x + "," + y + ") radius=" + radius);
    }
}

// Abstraction
public class Shape {
    protected DrawingApi api;

    public Shape(DrawingApi api) { this.api = api; }

    public void resize(double factor) { /* common logic */ }

    // Delegate drawing to the implementor
    public void draw() { api.drawCircle(0, 0, 1); }
}

// Refined abstraction
public class CircleShape extends Shape {
    private double radius;

    public CircleShape(DrawingApi api, double radius) {
        super(api);
        this.radius = radius;
    }

    @Override
    public void draw() {
        api.drawCircle(0, 0, radius);
    }
    @Override
    public void resize(double factor) {
        radius *= factor;
        System.out.println("Circle radius resized to " + radius);
    }
}

// Client code
DrawingApi raster = new RasterApi();
Shape rasterCircle = new CircleShape(raster, 5);
rasterCircle.draw();          // Raster: drawing circle at (0,0) radius=5
rasterCircle.resize(2);       // Circle radius resized to 10

DrawingApi vector = new VectorApi();
Shape vectorCircle = new CircleShape(vector, 3);
vectorCircle.draw();          // Vector: drawing circle at (0,0) radius=3
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class DrawingApi {
        <<interface>>
        +drawCircle()
    }
    class RasterApi {
        +drawCircle()
    }
    class VectorApi {
        +drawCircle()
    }
    class Shape {
        -DrawingApi api
        +Shape(DrawingApi)
        +resize()
        +draw()
    }
    class CircleShape {
        -double radius
        +CircleShape(DrawingApi, double)
        +draw()
        +resize()
    }
    DrawingApi <|-- RasterApi : implements
    DrawingApi <|-- VectorApi : implements
    CircleShape --> Shape : inherits
    Shape --> DrawingApi : uses
```

**Pros:**
- **Decouples abstraction from implementation** – both can vary independently.
- **Avoids class explosion** – you combine abstractions and implementations at runtime instead of compile‑time inheritance.
- **Runtime flexibility** – you can switch the implementor on the fly.

**Cons:**
- **Adds an extra layer** – one more object (the implementor reference) to manage.
- **Slightly more complex code** – need to understand the two‑hierarchy structure.
- **Potential overhead** – indirect method calls through the implementor.

**When to use:**
- When both the abstraction and the implementation families can vary and you want to combine them independently.
- When you want to avoid a permanent binding between the two (i.e., you may want to swap implementations at runtime).
- When you have a Cartesian product of classes that would otherwise explode.
