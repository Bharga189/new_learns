# Mediator Pattern
![Mediator animated diagram](images/diagram.jpg)

**Intent:** Define an object that encapsulates how a set of objects interact. Mediator promotes loose coupling by keeping objects from referring to each other explicitly, and it lets you vary their interaction independently.

**Problem:**
- You have many objects (colleagues) that communicate with each other directly, leading to tangled dependencies and hard‑to‑maintain code.
- Changing one colleague often requires changes to many others.

**Solution:**
- **Mediator** centralizes communication: each colleague knows only the mediator, not its fellow colleagues.
- Colleagues send messages (method calls) to the mediator, which forwards them to the appropriate colleague(s).

**Java Example (air traffic control):**

```java
// Mediator interface
public interface AirTrafficControl {
    void registerPlane(Plane plane);
    void sendMessage(String message, Plane from);
}

// Concrete mediator
public class AirportControl implements AirTrafficControl {
    private final java.util.List<Plane> planes = new java.util.ArrayList<>();

    @Override
    public void registerPlane(Plane plane) { planes.add(plane); }

    @Override
    public void sendMessage(String message, Plane from) {
        for (Plane p : planes) {
            if (p != from) {
                p.receiveMessage(message);
            }
        }
    }
}

// Colleague (Plane)
public class Plane {
    private final String id;
    private AirTrafficControl control;

    public Plane(String id) { this.id = id; }

    public void setControl(AirTrafficControl control) { this.control = control; }
    public void receiveMessage(String msg) {
        System.out.println("Plane " + id + " received: " + msg);
    }
    public void takeOff() {
        System.out.println("Plane " + id + " requesting takeoff");
        control.sendMessage("Takeoff cleared", this);
    }
}

// Client code
AirTrafficControl atc = new AirportControl();
Plane boeing = new Plane("Boeing-123");
Plane airbus = new Plane("Airbus-456");
atc.registerPlane(boeing);
atc.registerPlane(airbus);
boeing.setControl(atc);
airbus.setControl(atc);

boeing.takeOff(); // both planes get the message
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class AirTrafficControl {
        <<interface>>
        +registerPlane(Plane)
        +sendMessage(String, Plane)
    }
    class AirportControl {
        -List~Plane~ planes
        +registerPlane()
        +sendMessage()
    }
    class Plane {
        -String id
        -AirTrafficControl control
        +receiveMessage()
        +takeOff()
    }
    AirTrafficControl <|-- AirportControl : implements
    Plane --> AirTrafficControl : uses
    Plane : colleague
```

**Pros:**
- **Reduces coupling** – colleagues communicate through a single mediator, not directly.
- **Centralizes control logic** – easier to change interaction flow without touching each colleague.
- **Improves maintainability** – adding new colleagues only requires updating the mediator, not all other colleagues.

**Cons:**
- **Mediator can become a God object** – if it ends up knowing too much, it may violate Single Responsibility.
- **Introduces an extra layer** – one more class to understand and maintain.
- **Potential performance overhead** – all messages go through the mediator.

**When to use:**
- When a set of objects communicate in many complex ways.
- When direct references between colleagues would create a messy, unmaintainable network.
- When you want to vary the interaction behavior independently of the colleague classes.
