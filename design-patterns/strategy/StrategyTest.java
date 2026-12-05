import org.junit.jupiter.api.Test;
import java.io.PrintStream;
import java.io.ByteArrayOutputStream;
import static org.junit.jupiter.api.Assertions.assertEquals;

public class StrategyTest {

    // --- Example code from strategy.md ---
    public interface QuackBehavior {
        void quack();
    }

    public static final class Quack implements QuackBehavior {
        @Override public void quack() { System.out.println("Quack"); }
    }

    public static final class Squeak implements QuackBehavior {
        @Override public void quack() { System.out.println("Squeak"); }
    }

    public static final class MuteQuack implements QuackBehavior {
        @Override public void quack() { System.out.println("<< silence >>"); }
    }

    public static final class Duck {
        private QuackBehavior quackBehavior;

        public Duck(QuackBehavior qb) { this.quackBehavior = qb; }

        public void performQuack() {
            ByteArrayOutputStream bout = new ByteArrayOutputStream();
            PrintStream ps = new PrintStream(bout);
            Printstream old = System.out;
            System.setOut(ps);
            quackBehavior.quack();
            System.setOut(old);
            String output = bout.toString().trim();
            // store for later assertions
            setOutput(output);
        }
        private static volatile String lastOutput;
        private static void setOutput(String s) { lastOutput = s; }
        public static String getOutput() { return lastOutput; }
    }
    // --- End example code ---

    @Test
    public void quackWithQuackBehavior() {
        Duck mallard = new Duck(new Quack());
        mallard.performQuack();
        assertEquals("Quack", Duck.getOutput(), "Quack should print Quack");
    }

    @Test
    public void quackWithMuteQuack() {
        Duck rubber = new Duck(new MuteQuack());
        rubber.performQuack();
        assertEquals("<< silence >>", Duck.getOutput(), "MuteQuack should print silence");
    }

    @Test
    public void quackWithSqueakAfterChange() {
        Duck rubber = new Duck(new Quack());
        rubber.setQuackBehavior(new Squeak());
        rubber.performQuack();
        assertEquals("Squeak", Duck.getOutput(), "Squeak should print Squeak after change");
    }

    // Helper to expose setQuackBehavior
    public interface DuckWithSetter {
        void setQuackBehavior(QuackBehavior qb);
    }
    // In real usage, Duck has setQuackBehavior; we just test the above.
}
