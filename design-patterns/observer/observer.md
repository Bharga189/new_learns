# Observer Pattern
![Observer animated diagram](images/diagram.jpg)

**Intent:** Define a one‑to‑many dependency between objects so that when one object (subject) changes state, all its dependents (observers) are notified and updated automatically.

**Problem:**
- You have an object (e.g., a weather station) that many other objects (displays, loggers) need to stay in sync with.
- Manually updating each observer leads to tight coupling and scattered update logic.

**Solution:**
- **Subject** maintains a list of observers and provides methods to attach, detach, and notify them.
- **Observer** defines an update method that the subject calls when its state changes.
- Concrete observers implement the update to react accordingly.

**Java Example (weather station):**

```java
import java.util.ArrayList;
import java.util.List;

// Subject (the observable)
public class WeatherStation {
    private final List<Observer> observers = new ArrayList<>();
    private double temperature;
    private double humidity;

    public void addObserver(Observer o) { observers.add(o); }
    public void removeObserver(Observer o) { observers.remove(o); }
    protected void notifyObservers() {
        for (Observer o : observers) o.update(temperature, humidity);
    }

    public void setMeasurements(double temp, double hum) {
        this.temperature = temp;
        this.humidity = hum;
        notifyObservers();
    }
}

// Observer interface
public interface Observer {
    void update(double temperature, double humidity);
}

// Concrete observers
public class CurrentConditionsDisplay implements Observer {
    @Override
    public void update(double temp, double hum) {
        System.out.println("Current conditions: " + temp + "F, " + hum + "% humidity");
    }
}
public class StatisticsDisplay implements Observer {
    private double maxTemp = Double.MIN_VALUE;
    private double minTemp = Double.MAX_VALUE;
    private double sumTemp = 0;
    private int count = 0;

    @Override
    public void update(double temp, double hum) {
        sumTemp += temp; count++;
        if (temp > maxTemp) maxTemp = temp;
        if (temp < minTemp) minTemp = temp;
        System.out.println("Stats: avg="+(sumTemp/count)+" max="+maxTemp+" min="+minTemp);
    }
}

// Client code
WeatherStation station = new WeatherStation();
Observer cd = new CurrentConditionsDisplay();
Observer sd = new StatisticsDisplay();
station.addObserver(cd);
station.addObserver(sd);

station.setMeasurements(80, 65);
station.setMeasurements(82, 70);
```

**Mermaid Diagram:**

```mermaid
classDiagram
    class WeatherStation {
        -List~Observer~ observers
        +addObserver(o)
        +removeObserver(o)
        +notifyObservers()
        +setMeasurements()
    }
    class Observer {
        +update(temp, humidity)
    }
    class CurrentConditionsDisplay {
        +update(temp, humidity)
    }
    class StatisticsDisplay {
        +update(temp, humidity)
    }
    WeatherStation --> Observer : depends
    WeatherStation : maintains list
    CurrentConditionsDisplay : implements Observer
    StatisticsDisplay : implements Observer
```

**Pros:**
- **Decouples subject from observers** – both program to the `Observer` interface, not concrete classes.
- **Dynamic subscription** – you can add or remove observers at runtime.
- **Broadcast changes automatically** – any observer gets notified without the subject knowing who they are.

**Cons:**
- **Circular dependencies** – if observers modify the subject, can cause infinite update loops.
- **Order of notification not guaranteed** – depends on list iteration.
- **Memory leaks** – if observers outlive the subject and hold references, they may not be garbage collected.

**When to use:**
- When a change in one object must propagate to many others without tight coupling.
- When the set of observers is dynamic (added/removed at runtime).
- In event‑driven, UI, or model‑view patterns where views need to reflect model changes.
