# Factory Method Pattern
![Factory Method animated diagram](images/diagram.jpg)

**Intent:** Define an interface for creating an object, but let subclasses decide which class to instantiate. Let a class defer instantiation to subclasses.

**Problem:**
- A class cannot anticipate the class of objects it must create.
- You want to localize object creation and allow subclasses to specify the exact type.

**Solution:**
- **Creator** class declares a **factory method** that returns a new product object.
- Subclasses **override** the factory method to return an instance of a concrete product.
- The core logic uses the product through its interface, not caring about the concrete type.

**Java Example (Document creator):**

```java
// Product interface
public interface Document {
    void print();
}

// Concrete products
public class PdfDocument implements Document {
    public void print() { System.out.println("Printing PDF"); }
}
public class WordDocument implements Document {
    public void print() { System.out.println("Printing Word"); }
}

// Creator abstract class
public abstract class Creator {
    // Factory method to be overridden
    public abstract Document factoryMethod();

    // Some business logic that uses the product
    public void anOperation() {
        Document doc = factoryMethod();
        doc.print();
    }
}

// Concrete creators
public class PdfCreator extends Creator {
    @Override
    public Document factoryMethod() { return new PdfDocument(); }
}
public class WordCreator extends Creator {
    @Override
    public Document factoryMethod() { return new WordDocument(); }
}

// Client code
Creator creator = new PdfCreator();
creator.anOperation(); // prints "Printing PDF"
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Creator {
        +factoryMethod(): Document
        +anOperation()
    }
    class PdfCreator {
        +factoryMethod(): Document
    }
    class WordCreator {
        +factoryMethod(): Document
    }
    class Document {
        +print()
    }
    class PdfDocument {
        +print()
    }
    class WordDocument {
        +print()
    }
    Creator <|-- PdfCreator
    Creator <|-- WordCreator
    PdfCreator --> PdfDocument
    WordCreator --> WordDocument
    Creator : uses product
```

**Pros:**
- **Loose coupling** – client code interacts with a creator abstraction, not concrete classes.
- **Open/Closed** – you can add new product types by adding new subclasses without modifying existing code.
- **Clear separation** of creation logic from business logic.

**Cons:**
- **Increases number of classes** – each product needs a concrete creator subclass.
- **Clients must know which subclass to use** – sometimes you need a factory of factories (Abstract Factory) to abstract this further.
- **May complicate simple hierarchies** where one creator suffices.

**When to use:**
- When a class can't anticipate the object it needs to create.
- When you want to delegate instantiation to subclasses.
- When you need to localize product creation for easier testing or configuration.
