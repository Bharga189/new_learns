import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class ObserverTest {

    // --- Example code from observer.md ---
    public interface Observer {
        void update(double temperature, double humidity);
    }

    public static class WeatherStation {
        private final java.util.List<Observer> observers = new java.util.ArrayList<>();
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

    public static class CurrentConditionsDisplay implements Observer {
        private boolean notified = false;
        @Override public void update(double temp, double hum) {
            System.out.println("Current conditions: " + temp + "F, " + hum + "% humidity");
            notified = true;
        }
        public boolean wasNotified() { return notified; }
    }
    // --- End example code ---

    @Test
    public void observerGetsNotified() {
        WeatherStation station = new WeatherStation();
        CurrentConditionsDisplay cd = new CurrentConditionsDisplay();
        station.addObserver(cd);

        station.setMeasurements(80, 65);
        assertTrue(cd.wasNotified(), "Observer should have been notified after setMeasurements");
    }
}
