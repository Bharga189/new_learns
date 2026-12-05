# Singleton Pattern
![Singleton animated diagram](images/diagram.jpg)

**Intent:** Ensure a class has only one instance and provide a global point of access to it.

**Problem:**
- You need exactly one instance of a class (e.g., a configuration manager, a connection pool, a logger).
- Global access to that instance without passing it around explicitly.

**Solution:**
- Make the constructor private.
- Provide a static method that creates or returns the single cached instance.

**Java Example:**

```java
public final class ConfigLoader {
    // 1. Hold the single instance
    private static ConfigLoader instance;

    // 2. Private constructor to prevent instantiation
    private ConfigLoader() {}

    // 3. Public method to get the instance (lazy initialization)
    public static ConfigLoader getInstance() {
        if (instance == null) {
            instance = new ConfigLoader();
        }
        return instance;
    }

    public void load(String path) {
        // simulate loading configuration
        System.out.println("Loading config from: " + path);
    }
}
```

**Usage:**

```java
ConfigLoader cfg = ConfigLoader.getInstance();
cfg.load("config.properties");
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class ConfigLoader {
        -static ConfigLoader instance
        +static ConfigLoader getInstance()
        +load(String)
    }
    ConfigLoader --> Singleton : implements pattern
```

**Pros:**
- **Controlled access** to the sole instance.
- **Saves memory** by not creating multiple instances.
- **Global convenience** – no need to pass the reference everywhere.

**Cons:**
- **Hidden dependencies** – makes unit testing harder because the instance is globally accessible.
- **Potential concurrency issues** – unless properly synchronized (e.g., `enum` approach or `volatile` double‑checked locking).
- **Violates Single Responsibility Principle** – the class both does its job and controls its own instantiation.

**When to use:**
- When exactly one object is needed to coordinate actions across the system.
- When the class must be accessible from a wide range of clients.
