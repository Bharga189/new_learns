# Strategy Pattern
![Strategy animated diagram](images/diagram.gif)

**Intent:** Define a family of algorithms, encapsulate each one, and make them interchangeable. Strategy lets the algorithm vary independently from clients that use it.

**Problem:**
- You have multiple ways to perform a task (e.g., sorting, compression, pricing) and want to switch between them at runtime without cluttering the client code with conditional logic.

**Solution:**
- **Strategy** interface declares the common algorithm signature.
- **ConcreteStrategy** classes implement the algorithm differently.
- **Context** holds a reference to a Strategy object and delegates the work to it. The context can switch strategies on the fly.

**Java Example (duck‑simulation with quack behaviors):**

```java
// Strategy interface
public interface QuackBehavior {
    void quack();
}

// Concrete strategies
public class Quack implements QuackBehavior {
    @Override public void quack() { System.out.println("Quack"); }
}
public class Squeak implements QuackBehavior {
    @Override public void quack() { System.out.println("Squeak"); }
}
public class MuteQuack implements QuackBehavior {
    @Override public void quack() { System.out.println("<< silence >>"); }
}

// Context
public class Duck {
    private QuackBehavior quackBehavior;

    public Duck(QuackBehavior qb) { this.quackBehavior = qb; }

    public void performQuack() { quackBehavior.quack(); }

    // Runtime strategy change
    public void setQuackBehavior(QuackBehavior qb) { this.quackBehavior = qb; }
}

// Client code
Duck mallard = new Duck(new Quack());
mallard.performQuack();          // "Quack"

Duck rubber = new Duck(new MuteQuack());
rubber.performQuack();          // "<< silence >>"

// Change strategy after creation
rubber.setQuackBehavior(new Squeak());
rubber.performQuack();          // "Squeak"
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class QuackBehavior {
        <<interface>>
        +quack()
    }
    class Quack {
        +quack()
    }
    class Squeak {
        +quack()
    }
    class MuteQuack {
        +quack()
    }
    class Duck {
        -QuackBehavior quackBehavior
        +performQuack()
        +setQuackBehavior()
    }
    QuackBehavior <|-- Quack
    QuackBehavior <|-- Squeak
    QuackBehavior <|-- MuteQuack
    Duck --> QuackBehavior : uses
```

**Pros:**
- **Eliminates conditional logic** – switching algorithms becomes a matter of assigning a different strategy object.
- **Open/Closed** – you can add new strategies without modifying the context or existing strategies.
- **Testability** – each strategy can be tested in isolation.

**Cons:**
- **Clients must know which strategy to use** – sometimes you need a factory or configuration to select the right one.
- **Increased number of classes** – each algorithm gets its own class.
- **Strategy state** – if a strategy needs context data, you must pass it explicitly or via the constructor.

**When to use:**
- When many variants of an algorithm are possible and you want to select one at runtime.
- When the algorithm's implementation details should be hidden from the client.
- When you need to switch strategies dynamically based on input or environment.
