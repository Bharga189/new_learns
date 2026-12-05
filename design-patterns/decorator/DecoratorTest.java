import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class DecoratorTest {

    // --- Example code from decorator.md ---
    public interface Coffee {
        double cost();
        String description();
    }

    public static final class SimpleCoffee implements Coffee {
        @Override public double cost() { return 1.00; }
        @Override public String description() { return "Simple Coffee"; }
    }

    public static abstract class CoffeeDecorator implements Coffee {
        protected Coffee wrappedCoffee;
        public CoffeeDecorator(Coffee c) { this.wrappedCoffee = c; }
        @Override public double cost() { return wrappedCoffee.cost(); }
        @Override public String description() { return wrappedCoffee.description(); }
    }

    public static final class MilkDecorator extends CoffeeDecorator {
        public MilkDecorator(Coffee c) { super(c); }
        @Override public double cost() { return wrappedCoffee.cost() + 0.50; }
        @Override public String description() { return wrappedCoffee.description() + ", Milk"; }
    }

    public static final class SugarDecorator extends CoffeeDecorator {
        public SugarDecorator(Coffee c) { super(c); }
        @Override public double cost() { return wrappedCoffee.cost() + 0.20; }
        @Override public String description() { return wrappedCoffee.description() + ", Sugar"; }
    }
    // --- End example code ---

    @Test
    public void costAndDescriptionAccumulate() {
        Coffee myCoffee = new MilkDecorator(new SugarDecorator(new SimpleCoffee()));
        assertEquals(1.70, myCoffee.cost(), "Simple(1.00) + Milk(0.50) + Sugar(0.20) = 1.70");
        assertEquals("Simple Coffee, Milk, Sugar", myCoffee.description(),
                "Description should list all additions");
    }
}
