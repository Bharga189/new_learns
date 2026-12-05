# Template Method Pattern
![Template Method animated diagram](images/diagram.gif)

**Intent:** Define the skeleton of an algorithm in an operation, deferring some steps to subclasses. Template Method lets subclasses redefine certain steps of an algorithm without changing the algorithm's structure.

**Problem:**
- You have several classes that share a common algorithm structure but differ in some steps.
- Duplicating the algorithm in each class leads to maintenance nightmare; you want a single place for the skeleton.

**Solution:**
- **AbstractClass** defines a **templateMethod()** method that calls a sequence of "primitive operations".
- Some primitive operations are **abstract** (must be implemented by subclasses) and some are **concrete** (default implementation).
- Subclasses implement only the abstract steps; the skeleton remains in the parent.

**Java Example (holiday preparation):**

```java
// Abstract class with template method
public abstract class Holiday {
    // Final template method – structure cannot be changed
    public final void prepare() {
        decideMenu();
        shopForFood();
        cook();
        serve();
    }

    // Concrete step – same for all holidays
    private void shopForFood() {
        System.out.println("Going to the market");
    }

    // Concrete step – same for all holidays
    private void serve() {
        System.out.println("Serving the meal");
    }

    // Abstract steps – to be implemented by subclasses
    protected abstract void decideMenu();
    protected abstract void cook();
}

// Concrete subclass: Christmas
public class Christmas extends Holiday {
    @Override
    protected void decideMenu() {
        System.out.println("Deciding on roast turkey and mince pies");
    }
    @Override
    protected void cook() {
        System.out.println("Cooking the turkey for hours");
    }
}

// Concrete subclass: Easter
public class Easter extends Holiday {
    @Override
    protected void decideMenu() {
        System.out.println("Deciding on hot cross buns and lamb");
    }
    @Override
    protected void cook() {
        System.out.println("Roasting the lamb");
    }
}

// Client code
Holiday christmas = new Christmas();
christmas.prepare();
System.out.println("---");
Holiday easter = new Easter();
easter.prepare();
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Holiday {
        +final prepare()
        -shopForFood()
        -serve()
        +decideMenu()
        +cook()
    }
    class Christmas {
        +decideMenu()
        +cook()
    }
    class Easter {
        +decideMenu()
        +cook()
    }
    Holiday <|-- Christmas : extends
    Holiday <|-- Easter : extends
```

**Pros:**
- **Code reuse** – the invariant parts of the algorithm live in one place.
- **Flexibility** – subclasses can override specific steps without rewriting the whole algorithm.
- **Consistency** – ensures all subclasses follow the same overall structure.

**Cons:**
- **Rigid skeleton** – the order of steps defined in the template method cannot be changed by subclasses.
- **Complexity** – if many steps vary, the abstract class can become cluttered with many abstract methods.
- **Template method can be overridden** – if not declared `final`, a subclass might accidentally change the algorithm's flow.

**When to use:**
- When the same algorithm structure is needed in many classes, but some steps vary.
- When you want to enforce a specific order of execution while allowing customization of individual steps.
- To avoid code duplication across classes with a common flow.
