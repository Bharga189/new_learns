# Flyweight Pattern
![Flyweight animated diagram](images/diagram.gif)

**Intent:** Use sharing to support large numbers of fine‑grained objects efficiently.

**Problem:**
- You need to create a very large quantity of objects (e.g., thousands of tree nodes, characters in a document) that consume a lot of memory because each stores intrinsic state plus lots of extrinsic state.
- Storing all objects explicitly is infeasible.

**Solution:**
- **Flyweight** interface declares the methods that use intrinsic (shared) state.
- **ConcreteFlyweight** implements the interface and stores intrinsic state; extrinsic state is passed in by the client when operations are performed.
- **FlyweightFactory** creates and manages a pool of shared flyweights, keyed by intrinsic state, ensuring that duplicate objects are reused.

**Java Example (character text rendering):**

```java// Intrinsic (shared) state: character value and font style
public interface Flyweight {
    void render(String extrinsicState);
}

// Concrete flyweight: a specific character
public class CharacterFlyweight implements Flyweight {
    private final char intrinsicChar;
    private final String fontName;
    private final int fontSize;

    public CharacterFlyweight(char c, String font, int size) {
        this.intrinsicChar = c;
        this.fontName = font;
        this.fontSize = size;
    }

    @Override
    public void render(String color) {
        System.out.println("Rendering char '" + intrinsicChar + "' in color " + color
                + " using font " + fontName + " size " + fontSize);
    }
}

// FlyweightFactory
public class FlyweightFactory {
    private final java.util.Map<String, Flyweight> pool = new java.util.HashMap<>();

    public Flyweight getFlyweight(char key) {
        String cacheKey = String.valueOf(key);
        Flyweight flyweight = pool.get(cacheKey);
        if (flyweight == null) {
            // For demo, use default font/size; in real code you might vary based on key
            flyweight = new CharacterFlyweight(key, "Arial", 12);
            pool.put(cacheKey, flyweight);
        }
        return flyweight;
    }
}

// Client code (rendering a document)
public class Document {
    public static void main(String[] args) {
        FlyweightFactory factory = new FlyweightFactory();

        // Render many 'A' characters – only one CharacterFlyweight will be shared
        for (int i = 0; i < 10_000; i++) {
            Flyweight fw = factory.getFlyweight('A');
            fw.render("red"); // extrinsic state: color
        }
        System.out.println("Total unique flyweights created: " + factory.pool.size());
    }
}
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Flyweight {
        <<interface>>
        +render(extrinsicState)
    }
    class CharacterFlyweight {
        -char intrinsicChar
        -String fontName
        -int fontSize
        +render()
    }
    class FlyweightFactory {
        -Map~String, Flyweight~ pool
        +getFlyweight()
    }
    Flyweight <|-- CharacterFlyweight : implements
    FlyweightFactory --> Flyweight : returns
```

**Pros:**
- **Memory savings** – sharing intrinsic state dramatically reduces memory footprint when dealing with many objects.
- **Performance** – fewer objects to instantiate and garbage‑collect.
- **Scalable** – can handle millions of fine‑grained items.

**Cons:**
- **Extrinsic state management** – client must pass mutable state; care must be taken to avoid side effects.
- **Overhead for small collections** – the pattern adds complexity and map lookup overhead that isn't worthwhile for few objects.
- **Not thread‑safe by default** – concurrent access to the factory may require synchronization.

**When to use:**
- When you have a large number of similar objects (tens of thousands or more).
- When much of the object's state can be made extrinsic (passed in at operation time).
- When memory usage is a concern and you can afford the slight complexity to achieve sharing.
