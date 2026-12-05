import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;

public class FactoryMethodTest {

    // --- Example code from factory-method.md ---
    public interface Document {
        void print();
    }

    public static final class PdfDocument implements Document {
        @Override public void print() { System.out.println("Printing PDF"); }
    }

    public static final class WordDocument implements Document {
        @Override public void print() { System.out.println("Printing Word"); }
    }

    public static final abstract class Creator {
        public abstract Document factoryMethod();

        public void anOperation() {
            Document doc = factoryMethod();
            doc.print();
        }
    }

    public static final class PdfCreator extends Creator {
        @Override public Document factoryMethod() { return new PdfDocument(); }
    }

    public static final class WordCreator extends Creator {
        @Override public Document factoryMethod() { return new WordDocument(); }
    }
    // --- End example code ---

    @Test
    public void createsPdfDocument() {
        Creator creator = new PdfCreator();
        Document doc = creator.factoryMethod();
        assertInstanceOf(PdfDocument.class, doc,
                "PdfCreator.factoryMethod() should return a PdfDocument");
    }
}
