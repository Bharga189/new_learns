# Builder Pattern
![Builder animated diagram](images/diagram.gif)

**Intent:** Separate the construction of a complex object from its representation so that the same construction process can create different representations.

**Problem:**
- Creating objects with many optional parameters or complex initialization logic leads to telescoping constructors or messy builder code.
- You want to allow different representations (e.g., a `Meal` with different items) using the same construction process.

**Solution:**
- **Builder** class holds the parts of the product step‑by‑step.
- A **Director** (optional) controls the order of construction.
- The final `build()` method returns the immutable product.

**Java Example (Meal builder):**

```java
// Product: an immutable meal
public class Meal {
    private final String drink;
    private final String main;
    private final String side;
    private final boolean dessert;

    private Meal(Builder builder) {
        this.drink = builder.drink;
        this.main = builder.main;
        this.side = builder.side;
        this.dessert = builder.dessert;
    }

    @Override public String toString() {
        return "Meal{drinK='" + drink + "', main='" + main + "', side='" + side + "', dessert=" + dessert + "}";
    }

    public static class Builder {
        private String drink = "Water";
        private String main = "Burger";
        private String side = "Fries";
        private boolean dessert = false;

        public Builder drink(String d) { this.drink = d; return this; }
        public Builder main(String m) { this.main = m; return this; }
        public Builder side(String s) { this.side = s; return this; }
        public Builder dessert(boolean d) { this.dessert = d; return this; }

        public Meal build() { return new Meal(this); }
    }
}

// Usage
Meal meal = new Meal.Builder()
    .drink("Coke")
    .main("Chicken")
    .side("Salad")
    .dessert(true)
    .build();
System.out.println(meal);
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Meal {
        -String drink
        -String main
        -String side
        -boolean dessert
        +Meal(Builder)
        +toString()
    }
    class Builder {
        -String drink
        -String main
        -String side
        -boolean dessert
        +drink(String)
        +main(String)
        +side(String)
        +dessert(boolean)
        +build()
    }
    Builder --> Meal : creates
```

**Pros:**
- **Readable code** – method chaining makes object creation expressive.
- **Flexibility** – you can create different representations using the same builder.
- **Immutable products** – the final object can be made immutable, improving thread safety.

**Cons:**
- **Extra class overhead** – requires a Builder class for each product.
- **May be overkill** for simple objects with few parameters.
- **Builder can become complex** if there are many optional components.

**When to use:**
- When constructing complex objects with many configuration options.
- When you need to produce various representations of the same object type.
- When you want to enforce proper initialization and immutability.
