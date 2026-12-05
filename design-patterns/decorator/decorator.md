# Decorator Pattern
![Decorator animated diagram](images/diagram.jpg)

**Intent:** Attach additional responsibilities to an object dynamically. Decorators provide a flexible alternative to subclassing for extending functionality.

**Problem:**
- You want to add behavior to individual objects without affecting other objects of the same class.
- Subclassing would create a proliferation of classes (e.g., CoffeeWithMilk, CoffeeWithSugar, CoffeeWithMilkAndSugar).

**Solution:**
- **Component** interface defines the base object.
- **ConcreteComponent** implements the component.
- **Decorator** implements the Component interface and holds a reference to a Component (the wrapped object). It adds behavior before/after delegating to the wrapped object.
- Multiple decorators can be stacked to add many responsibilities.

**Java Example ( coffee with condiments ):**

```java
// Component
public interface Coffee {
    double cost();
    String description();
}

// Concrete Component
public class SimpleCoffee implements Coffee {
    @Override public double cost() { return 1.00; }
    @Override public String description() { return "Simple Coffee"; }
}

// Decorator abstract
public abstract class CoffeeDecorator implements Coffee {
    protected Coffee wrappedCoffee;

    public CoffeeDecorator(Coffee c) { this.wrappedCoffee = c; }

    @Override public double cost() { return wrappedCoffee.cost(); }
    @Override public String description() { return wrappedCoffee.description(); }
}

// Concrete Decorators
public class MilkDecorator extends CoffeeDecorator {
    public MilkDecorator(Coffee c) { super(c); }
    @Override public double cost() { return wrappedCoffee.cost() + 0.50; }
    @Override public String description() { return wrappedCoffee.description() + ", Milk"; }
}

public class SugarDecorator extends CoffeeDecorator {
    public SugarDecorator(Coffee c) { super(c); }
    @Override public double cost() { return wrappedCoffee.cost() + 0.20; }
    @Override public String description() { return wrappedCoffee.description() + ", Sugar"; }
}

// Client code
Coffee myCoffee = new MilkDecorator(new SugarDecorator(new SimpleCoffee()));
System.out.println(myCoffee.description() + " $" + myCoffee.cost());
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Coffee {
        +cost()
        +description()
    }
    class SimpleCoffee {
        +cost()
        +description()
    }
    class CoffeeDecorator {
        -Coffee wrappedCoffee
        +cost()
        +description()
    }
    class MilkDecorator {
        +MilkDecorator(Coffee)
        +cost()
        +description()
    }
    class SugarDecorator {
        +SugarDecorator(Coffee)
        +cost()
        +description()
    }
    Coffee <|-- SimpleCoffee
    Coffee <|-- CoffeeDecorator
    CoffeeDecorator <|-- MilkDecorator
    CoffeeDecorator <|-- SugarDecorator
    CoffeeDecorator : wraps
    SimpleCoffee --> Coffee : implements
```

**Pros:**
- **Runtime flexibility** – you can add/remove responsibilities without changing the object's class.
- **Avoids class explosion** – instead of many subclasses for each combination, you compose decorators.
- **Follows Single Responsibility** – each decorator has one job (one piece of functionality).

**Cons:**
- **Debugging can be harder** – the call stack passes through many wrapper objects.
- **Order matters** – stacking decorators in different orders can produce different results.
- **Not all frameworks support transparent decoration** – some libraries expect the exact concrete type.

**When to use:**
- When you need to add responsibilities to objects at runtime.
- When it's impractical to use many subclasses for combinations of features.
- When you want to follow the Open/Closed principle: open for extension (new decorators), closed for modification (existing code).
