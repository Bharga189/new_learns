# Abstract Factory Pattern
![Abstract Factory animated diagram](images/diagram.gif)

**Intent:** Provide an interface for creating families of related or dependent objects without specifying their concrete classes.

**Problem:**
- You need to instantiate multiple related objects that must work together (e.g., UI components for different look-and-feel, or different database connections).
- Scattering concrete class instantiation throughout the code makes it hard to switch families or maintain consistency.

**Solution:**
- Define a **Factory** interface that declares creation methods for each product type in the family.
- Create **ConcreteFactory** implementations that produce objects of a specific variant.
- Clients use the factory interface, letting the concrete factory decide which concrete objects to instantiate.

**Java Example:**

```java
// Product interfaces
public interface Button {
    void paint();
}

public interface Checkbox {
    void render();
}

// Concrete products for Windows
public class WindowsButton implements Button {
    public void paint() { System.out.println("Windows Button"); }
}
public class WindowsCheckbox implements Checkbox {
    public void render() { System.out.println("Windows Checkbox"); }
}

// Concrete products for Linux
public class LinuxButton implements Button {
    public void paint() { System.out.println("Linux Button"); }
}
public class LinuxCheckbox implements Checkbox {
    public void render() { System.out.println("Linux Checkbox"); }
}

// Factory interface
public interface GUIFactory {
    Button createButton();
    Checkbox createCheckbox();
}

// Concrete factories
public class WindowsFactory implements GUIFactory {
    public Button createButton()  { return new WindowsButton(); }
    public Checkbox createCheckbox() { return new WindowsCheckbox(); }
}
public class LinuxFactory implements GUIFactory {
    public Button createButton()  { return new LinuxButton(); }
    public Checkbox createCheckbox() { return new LinuxCheckbox(); }
}

// Client code
GUIFactory factory = new WindowsFactory();
Button btn = factory.createButton();   // WindowsButton
Checkbox cb = factory.createCheckbox();// WindowsCheckbox
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class GUIFactory {
        +createButton()
        +createCheckbox()
    }
    class WindowsFactory {
        +createButton()
        +createCheckbox()
    }
    class LinuxFactory {
        +createButton()
        +createCheckbox()
    }
    class Button {
        +paint()
    }
    class Checkbox {
        +render()
    }
    class WindowsButton {
        +paint()
    }
    class WindowsCheckbox {
        +render()
    }
    class LinuxButton {
        +paint()
    }
    class LinuxCheckbox {
        +render()
    }
    GUIFactory <|-- WindowsFactory
    GUIFactory <|-- LinuxFactory
    WindowsFactory --> WindowsButton
    WindowsFactory --> WindowsCheckbox
    LinuxFactory --> LinuxButton
    LinuxFactory --> LinuxCheckbox
```

**Pros:**
- **Isolates concrete classes** – clients work with interfaces, not implementations.
- **Ensures consistency** within a product family (all products created by the same factory are compatible).
- **Facilitates adding new families** without modifying existing client code (Open/Closed Principle).

**Cons:**
- **More complex code** – introduces additional abstraction layers and many small classes.
- **Harder to extend** with new product types – you must update the factory interface and all implementations.
- **May not be necessary** if you only need a single product or simple object creation.

**When to use:**
- When your system must work with multiple families of related products.
- When you want to enforce that products created together are compatible.
- When you anticipate needing to introduce new product families without breaking existing code.
