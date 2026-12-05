# State Pattern
![State animated diagram](images/diagram.gif)

**Intent:** Allow an object to alter its behavior when its internal state changes. The object will appear to change its class.

**Problem:**
- An object's behavior depends on its current state, and you want to avoid a massive conditional statement (`if/else` or `switch`) checking the state.
- Adding new states should be easy without modifying the core class.

**Solution:**
- **Context** holds a reference to a **State** interface.
- **ConcreteState** classes implement the behavior associated with each state.
- When the Context's internal state changes, it replaces its State object with a different ConcreteState, which causes subsequent method calls to behave differently.

**Java Example (traffic light):**

```java
// State interface
public interface LightState {
    void pressButton(Light light);
}

// Concrete states
public class RedLight implements LightState {
    @Override
    public void pressButton(Light light) {
        System.out.println("Red -> turning Green");
        light.setState(new GreenLight());
    }
}
public class GreenLight implements LightState {
    @Override
    public void pressButton(Light light) {
        System.out.println("Green -> turning Yellow");
        light.setState(new YellowLight());
    }
}
public class YellowLight implements LightState {
    @Override
    public void pressButton(Light light) {
        System.out.println("Yellow -> turning Red");
        light.setState(new RedLight());
    }
}

// Context
public class Light {
    private LightState state;

    public Light() { state = new RedLight(); }

    public void setState(LightState state) { this.state = state; }

    public void pressButton() { state.pressButton(this); }
}

// Client code
Light trafficLight = new Light();
trafficLight.pressButton(); // Red -> turning Green, state becomes GreenLight
trafficLight.pressButton(); // Green -> turning Yellow, state becomes YellowLight
trafficLight.pressButton(); // Yellow -> turning Red, state becomes RedLight
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class Light {
        -LightState state
        +pressButton()
        +setState()
    }
    class LightState {
        <<interface>>
        +pressButton(Light)
    }
    class RedLight {
        +pressButton(Light)
    }
    class GreenLight {
        +pressButton(Light)
    }
    class YellowLight {
        +pressButton(Light)
    }
    Light --> LightState : uses
    LightState <|-- RedLight
    LightState <|-- GreenLight
    LightState <|-- YellowLight
```

**Pros:**
- **Eliminates large conditional statements** – behavior is distributed across state classes.
- **Open/Closed friendly** – add new states by creating new ConcreteState subclasses without touching Context.
- **Clear separation** – each state encapsulates its own logic.

**Cons:**
- **More classes** – each state requires its own class.
- **State transitions can become scattered** – if not carefully designed, transition logic may be duplicated.
- **Potential performance overhead** – object creation on each state change.

**When to use:**
- When an object's behavior depends on its state, and the state changes at runtime.
- When the conditional logic for states becomes complex and hard to maintain.
- When you want to allow states to be added or changed dynamically.
