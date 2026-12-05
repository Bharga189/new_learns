import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertSame;

public class SingletonTest {

    // --- Example code from singleton.md ---
    public static final class ConfigLoader {
        private static ConfigLoader instance;

        private ConfigLoader() {}

        public static ConfigLoader getInstance() {
            if (instance == null) {
                instance = new ConfigLoader();
            }
            return instance;
        }

        public void load(String path) {
            // simulate loading configuration
            System.out.println("Loading config from: " + path);
        }
    }
    // --- End example code ---

    @Test
    public void sameInstance() {
        ConfigLoader cfg1 = ConfigLoader.getInstance();
        ConfigLoader cfg2 = ConfigLoader.getInstance();
        assertSame(cfg1, cfg2, "getInstance() must always return the same instance");
    }
}
