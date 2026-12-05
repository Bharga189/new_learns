# Chain of Responsibility Pattern
![Chain Of Responsibility animated diagram](images/diagram.gif)

**Intent:** Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. Chain the receiving objects and pass the request along the chain until an object handles it.

**Problem:**
- You have many potential handlers for a request, but you don't want to specify which one will handle it explicitly.
- You want to decouple the sender from the handler(s) and allow dynamic reconfiguration of the chain.

**Solution:**
- **Handler** interface (or abstract class) declares a method for handling a request and a successor reference.
- **ConcreteHandler** implements the method; if it can handle the request, it does so; otherwise it forwards to its successor.
- The client sends the request to the first handler in the chain; the request travels until handled or the chain ends.

**Java Example (support ticket escalation):**

```java
// Handler interface
public interface SupportHandler {
    void setNext(SupportHandler next);
    void handleRequest(String ticket);
}

// Abstract base handler (optional, provides default successor management)
public abstract class AbstractHandler implements SupportHandler {
    private SupportHandler next;

    @Override
    public void setNext(SupportHandler next) {
        this.next = next;
    }

    // Return the next handler for chaining
    protected SupportHandler getNext() { return next; }
}

// Concrete handlers: different levels of support
public class JuniorSupport extends AbstractHandler {
    @Override
    public void handleRequest(String ticket) {
        if (ticket.contains("password")) {
            System.out.println("Junior: resetting password for " + ticket);
        } else if (getNext() != null) {
            System.out.println("Junior: cannot handle, passing to next");
            getNext().handleRequest(ticket);
        } else {
            System.out.println("Junior: no handler available for " + ticket);
        }
    }
}
public class SeniorSupport extends AbstractHandler {
    @Override
    public void handleRequest(String ticket) {
        if (ticket.contains("billing")) {
            System.out.println("Senior: handling billing issue for " + ticket);
        } else if (getNext() != null) {
            System.out.println("Senior: cannot handle, passing to next");
            getNext().handleRequest(ticket);
        } else {
            System.out.println("Senior: no handler available for " + ticket);
        }
    }
}
public class ManagerSupport extends AbstractHandler {
    @Override
    public void handleRequest(String ticket) {
        if (ticket.contains("legal")) {
            System.out.println("Manager: handling legal matter for " + ticket);
        } else if (getNext() != null) {
            System.out.println("Manager: cannot handle, passing to next");
            getNext().handleRequest(ticket);
        } else {
            System.out.println("Manager: no handler available for " + ticket);
        }
    }
}

// Client code
SupportHandler chain = new JuniorSupport();
chain.setNext(new SeniorSupport());
((AbstractHandler)chain.getNext()).setNext(new ManagerSupport());

chain.handleRequest("password reset needed");   // handled by Junior
chain.handleRequest("billing discrepancy");     // passes Junior->Senior, handled by Senior
chain.handleRequest("privacy lawsuit");        // passes all the way to Manager, handled by Manager
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class SupportHandler {
        +setNext(handler)
        +handleRequest(ticket)
    }
    class AbstractHandler {
        -next
        +setNext()
        +getNext()
    }
    class JuniorSupport {
        +handleRequest()
    }
    class SeniorSupport {
        +handleRequest()
    }
    class ManagerSupport {
        +handleRequest()
    }
    SupportHandler <|-- AbstractHandler : implements
    AbstractHandler <|-- JuniorSupport : extends
    AbstractHandler <|-- SeniorSupport : extends
    AbstractHandler <|-- ManagerSupport : extends
    JuniorSupport --> SeniorSupport : successor
    SeniorSupport --> ManagerSupport : successor
```

**Pros:**
- **Decouples sender and receiver** – the sender only knows the first handler, not the chain.
- **Flexible composition** – you can add, remove, or reorder handlers at runtime.
- **Reduces if/else ladders** – each handler decides independently.

**Cons:**
- **No guarantee of handling** – if no handler in the chain processes the request, it may be silently dropped.
- **Performance** – the request may travel through many handlers before being handled (or not).
- **Debugging can be tricky** – the path a request takes may not be obvious.

**When to use:**
- When multiple objects can handle a request, but the specific handler is not known a priori.
- When you want to issue a request to one of several objects without specifying which one explicitly.
- When the set of handlers may change at runtime (e.g., dynamic support tiers).
