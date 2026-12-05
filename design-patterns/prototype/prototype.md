# Prototype Pattern
![Prototype animated diagram](images/diagram.jpg)

**Intent:** Specify the kinds of objects to create using a prototypical instance, and create new objects by copying this prototype.

**Problem:**
- Creating objects from scratch is expensive (e.g., heavy initialization, reading from DB, allocating resources).
- You want to avoid the cost of instantiation and still get a copy with possibly slight variations.

**Solution:**
- Implement the **Cloneable** interface (or a custom `clone()` method).
- The prototype registers itself and client code calls `clone()` to get a shallow or deep copy.
- Optionally use a **Prototype Registry** to store named prototypes and retrieve/copy them.

**Java Example (registered prototypes):**

```java
import java.util.HashMap;
import java.util.Map;

// Prototype interface
public interface Prototype {
    Prototype clone();
}

// Concrete prototype
public class User implements Prototype {
    private String name;
    private Address address; // complex object

    public User(String name, Address addr) {
        this.name = name;
        this.address = addr;
    }

    @Override
    public Prototype clone() {
        // shallow copy – address is shared; for deep copy use serialization or copy constructor
        return new User(this.name, this.address);
    }

    @Override public String toString() {
        return "User{name='" + name + "', address=" + address + "}";
    }
}

// Simple address class
public class Address {
    private String city;
    public Address(String city) { this.city = city; }
    @Override public String toString() { return "Address{city='" + city + "'}"; }
}

// Prototype registry
public class PrototypeRegistry {
    private static final Map<String, Prototype> prototypes = new HashMap<>();

    public static void register(String key, Prototype proto) { prototypes.put(key, proto); }
    public static Prototype get(String key) { return prototypes.get(key).clone(); }
}

// Usage
PrototypeRegistry.register("alice", new User("Alice", new Address("NYC")));
PrototypeRegistry.register("bob",   new User("Bob",   new Address("LA")));

User aliceCopy = (User) PrototypeRegistry.get("alice");
System.out.println(aliceCopy);
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Prototype {
        +clone(): Prototype
    }
    class User {
        -String name
        -Address address
        +clone(): Prototype
        +toString()
    }
    class Address {
        -String city
        +toString()
    }
    class PrototypeRegistry {
        +register(String, Prototype)
        +get(String): Prototype
    }
    User --> Prototype : implements
    PrototypeRegistry --> Prototype : uses
    PrototypeRegistry : static methods
```

**Pros:**
- **Avoids expensive initialization** – copying is usually cheaper than constructing from scratch.
- **Flexibility** – you can alter the prototype's state before cloning, or use subclasses for variation.
- **Simple when shallow copy suffices** – just override `clone()`.

**Cons:**
- **Shallow vs. deep copy complexity** – default `clone()` does shallow; deep copy requires care (serialization, copy constructor).
- **Not all classes are clone‑able** – especially those with final fields or native resources.
- **Cloning can be confusing** – developers may not understand the difference between shallow and deep copy.

**When to use:**
- When object creation is costly and you need many instances with small differences.
- When you want to avoid subclassing just for different configurations.
- When you can control the cloning process (e.g., using a prototype registry).
