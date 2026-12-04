import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.invoke.MethodHandle;

import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_BYTE;
import static java.lang.foreign.ValueLayout.JAVA_INT;
import static java.lang.foreign.ValueLayout.JAVA_LONG;

/**
 * Scenario 1 - the "hello world" of the Foreign Function & Memory API:
 * call plain C functions and move strings across the language boundary.
 *
 * <p>Real use: every FFM integration starts here. The steps are always the same
 * <ol>
 *   <li>find the library and the symbol name,</li>
 *   <li>describe the C signature with a {@link FunctionDescriptor},</li>
 *   <li>get a {@link MethodHandle} and invoke it,</li>
 *   <li>allocate native memory in an {@link Arena} so it is freed again.</li>
 * </ol>
 *
 * <p>Run: {@code ./run.sh HelloNative}
 * (that script adds {@code --enable-native-access=ALL-UNNAMED}; without it a
 * restricted-method warning appears on JDK 22+ and future releases may refuse to run).
 */
public class HelloNative {

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();

        // The "default lookup" already knows the C runtime that the JVM itself links
        // against: glibc on Linux/macOS, the UCRT/msvcrt on Windows.
        SymbolLookup libc = linker.defaultLookup();

        // ---- describe the C functions ---------------------------------------
        // size_t strlen (const char *s)         size_t == 8 bytes on 64-bit
        MethodHandle strlen = linker.downcallHandle(
                libc.find("strlen").orElseThrow(() -> new UnsatisfiedLinkError("strlen")),
                FunctionDescriptor.of(JAVA_LONG, ADDRESS));

        // int toupper (int c)                   note: C int, not Java char
        MethodHandle toupper = linker.downcallHandle(
                libc.find("toupper").orElseThrow(() -> new UnsatisfiedLinkError("toupper")),
                FunctionDescriptor.of(JAVA_INT, JAVA_INT));

        try (Arena arena = Arena.ofConfined()) {
            // ---- Java -> C: a UTF-8, NUL-terminated copy of the String --------
            String text = "Héllo, Panama!";
            MemorySegment cText = arena.allocateFrom(text); // allocated + NUL added for us
            long byteCount = (long) strlen.invoke(cText);

            System.out.println("Java String      : " + text);
            System.out.printf("Java length()    : %d chars%n", text.length());
            System.out.printf("C strlen()       : %d bytes (UTF-8, é is 2 bytes)%n", byteCount);
            System.out.println();

            // ---- C -> Java: read the bytes back ------------------------------
            // Works in place: toupper() takes a byte, we store the result back.
            for (long i = 0; i < byteCount; i++) {
                int unsignedByte = cText.get(JAVA_BYTE, i) & 0xFF;   // C wants 0..255, not -128..127
                cText.set(JAVA_BYTE, i, (byte) (int) toupper.invoke(unsignedByte));
            }
            System.out.println("after C toupper(): " + cText.getString(0));

            // ---- the classic trap: a Java String may contain NUL -------------
            MemorySegment withNul = arena.allocateFrom("abc\0def");
            System.out.printf("%nC sees strlen(\"abc\\0def\") as %d - the String was copied, "
                    + "but C stops at the first NUL byte%n", (long) strlen.invoke(withNul));

            // ---- the other classic trap: do not pass NULL by accident --------
            // SymbolLookup#find returns Optional; always handle "symbol missing".
            System.out.println("\ntoupper present in default lookup: " + libc.find("toupper").isPresent());
            System.out.println("nonexistent symbol present      : " + libc.find("definitely_not_a_function").isPresent());

            // ---- sizes of the C types we used, for reference -----------------
            System.out.println("\nValueLayout sizes: JAVA_INT=" + JAVA_INT.byteSize()
                    + " JAVA_LONG=" + JAVA_LONG.byteSize()
                    + " ADDRESS=" + ADDRESS.byteSize()
                    + " (pointer size of this JVM)");
            System.out.println("strlen handle type: " + strlen.type() + "   (C size_t -> JAVA_LONG, char* -> ADDRESS)");
        }
        System.out.println("\nArena closed -> the native copies are gone. No free() needed.");
    }
}
