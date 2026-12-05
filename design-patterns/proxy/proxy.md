# Proxy Pattern
![Proxy animated diagram](images/diagram.jpg)

**Intent:** Provide a surrogate or placeholder for another object to control access to it.

**Problem:**
- You want to defer the creation or loading of a heavy object (e.g., large image, database connection) until it's actually needed.
- You need access control, logging, or caching without modifying the real subject's code.

**Solution:**
- **Subject** interface defines the common interface.
- **RealSubject** implements the real business logic.
- **Proxy** implements the Subject interface and holds a reference to the RealSubject. The proxy creates the RealSubject on demand (lazy initialization) and can add behavior before/after delegating calls.

**Java Example (virtual proxy for large image loading):**

```java
// Subject interface
public interface Image {
    void display();
}

// RealSubject: the actual heavy image
public class RealImage implements Image {
    private final String filename;

    public RealImage(String filename) { this.filename = filename; // simulate heavy load }
    @Override
    public void display() {
        System.out.println("Displaying image: " + filename);
        // heavy loading logic would happen here
    }
}

// Proxy: virtual proxy that creates RealImage on first display
public class ProxyImage implements Image {
    private RealImage realImage;
    private final String filename;

    public ProxyImage(String filename) { this.filename = filename; }

    @Override
    public void display() {
        if (realImage == null) {
            System.out.println("Loading image: " + filename);
            realImage = new RealImage(filename); // lazy initialization
        }
        realImage.display();
    }
}

// Client code
Image img = new ProxyImage("high_res_photo.jpg");
img.display();   // loads and displays
img.display();   // displays again, no re‑load (proxy reuses RealImage)
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Image {
        <<interface>>
        +display()
    }
    class RealImage {
        -String filename
        +RealImage()
        +display()
    }
    class ProxyImage {
        -RealImage realImage
        -String filename
        +ProxyImage()
        +display()
    }
    Image <|-- RealImage : implements
    Image <|-- ProxyImage : implements
    ProxyImage --> RealImage : delegates to
```

**Pros:**
- **Lazy initialization** – the real object is created only when first needed, saving resources.
- **Access control** – you can check permissions before forwarding to the real subject.
- **Logging/ caching** – additional behavior can be added without changing the real subject.
- **Reduces memory footprint** – heavy objects are not kept in memory if never used.

**Cons:**
- **First call may be slower** – due to the initialization overhead.
- **Additional class** – one more class to maintain.
- **Potential confusion** – developers may not realize the proxy is transparent and behaves like the real subject.

**When to use:**
- When you need to defer the creation of an expensive object.
- When you want to add a layer of protection or caching.
- When you want to implement reference counting or lazy loading for remote resources.
