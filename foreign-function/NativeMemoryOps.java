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
 * Scenario 2 - off-heap buffers and bulk native calls (memset / memcpy).
 *
 * <p>Real use: streaming, codecs, serialization, database or cache buffers.
 * Copying tens of megabytes per request in a Java loop is slow; one native bulk
 * call is not. This example also shows the two safety guarantees the FFM API
 * gives you for free:
 * <ul>
 *   <li>every write is bounds-checked against the segment size,</li>
 *   <li>a segment can never be used after its {@link Arena} is closed.</li>
 * </ul>
 *
 * <p>The calls are made with {@code Linker.Option.critical(true)}: a short,
 * non-blocking function that must not call back into Java. That skips the
 * thread-state transitions of a normal downcall and is noticeably faster.
 *
 * <p>Run: {@code ./run.sh NativeMemoryOps}
 */
public class NativeMemoryOps {

    private static final long MB = 1024L * 1024L;
    private static final long SIZE = 64 * MB;      // 64 MiB buffers
    private static final int ROUNDS = 5;

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();
        SymbolLookup libc = linker.defaultLookup();

        // void *memset(void *s, int c, size_t n)   -- note: returns the pointer
        MethodHandle memset = linker.downcallHandle(
                libc.find("memset").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, JAVA_INT, JAVA_LONG),
                Linker.Option.critical(true));

        // void *memcpy(void *dest, const void *src, size_t n)
        MethodHandle memcpy = linker.downcallHandle(
                libc.find("memcpy").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, ADDRESS, JAVA_LONG),
                Linker.Option.critical(true));

        try (Arena arena = Arena.ofConfined()) {
            // allocate(size, alignment) - one malloc for the whole lifetime of the arena
            MemorySegment src = arena.allocate(SIZE, 4096);
            MemorySegment dst = arena.allocate(SIZE, 4096);
            byte[] heapSrc = new byte[(int) SIZE];
            byte[] heapDst = new byte[(int) SIZE];

            // ---------------- fill: native memset vs Arrays.fill -------------
            long nativeFill = time(r -> memset.invoke(src, 0x2A, SIZE));
            long javaFill = time(r -> {
                java.util.Arrays.fill(heapSrc, (byte) 0x2A);
                return null;
            });
            report("fill  ", nativeFill, javaFill);

            // ---------------- copy: native memcpy vs System.arraycopy --------
            long nativeCopy = time(r -> memcpy.invoke(dst, src, SIZE));
            long javaCopy = time(r -> {
                System.arraycopy(heapSrc, 0, heapDst, 0, (int) SIZE);
                return null;
            });
            report("copy  ", nativeCopy, javaCopy);

            // ---------------- copy: FFM bulk copy (no downcall) --------------
            MemorySegment fromHeap = MemorySegment.ofArray(heapSrc);
            long ffmCopy = time(r -> {
                MemorySegment.copy(fromHeap, 0, dst, 0, SIZE);
                return null;
            });
            report("copy* ", ffmCopy, javaCopy);

            System.out.println("\n* MemorySegment.copy: pure-Java bulk copy, best for mixing heap and native");
            System.out.printf("verification: dst[0]=%d dst[last]=%d (expected 42)%n",
                    dst.get(JAVA_BYTE, 0), dst.get(JAVA_BYTE, SIZE - 1));

            // ---------------- safety 1: bounds checking ----------------------
            try {
                src.set(JAVA_BYTE, SIZE, (byte) 1);        // one byte past the end
                System.out.println("ERROR: out-of-bounds write was not rejected");
            } catch (IndexOutOfBoundsException e) {
                System.out.println("bounds check   : rejected a write at offset SIZE (IndexOutOfBoundsException)");
            }

            // ---------------- safety 2: no use after free --------------------
            MemorySegment escaped;
            try (Arena shortLived = Arena.ofConfined()) {
                escaped = shortLived.allocate(16);
            }
            try {
                escaped.get(JAVA_BYTE, 0);
                System.out.println("ERROR: use-after-free was not rejected");
            } catch (IllegalStateException e) {
                System.out.println("lifetime check : rejected access after Arena.close() (IllegalStateException)");
            }

            // ---------------- what is actually addressable -------------------
            System.out.printf("%nnative segment: %d bytes at address 0x%x, alignment honored%n",
                    src.byteSize(), src.address());
            System.out.println("heap byte[]   : " + heapSrc.length + " bytes, address is not exposed to native code");
        }
        System.out.println("\nArena closed -> both native buffers returned to the OS.");
    }

    // ---- tiny timing helpers -------------------------------------------------

    /** A bulk operation we want to measure. */
    private interface BulkOp {
        Object run(int round) throws Throwable;
    }

    private static long time(BulkOp op) throws Throwable {
        for (int i = 0; i < 3; i++) {          // warm-up: let the JIT settle
            op.run(i);
        }
        long start = System.nanoTime();
        for (int i = 0; i < ROUNDS; i++) {
            op.run(i);
        }
        return System.nanoTime() - start;
    }

    private static void report(String label, long nativeNanos, long javaNanos) {
        double gbs = (SIZE * (double) ROUNDS) / nativeNanos;   // bytes per ns == GB per s
        System.out.printf("%s native %6.1f ms (%5.2f GB/s) | java %6.1f ms (%5.2f GB/s) | %.2fx%n",
                label, nativeNanos / 1e6, gbs,
                javaNanos / 1e6, (SIZE * (double) ROUNDS) / javaNanos,
                (double) javaNanos / nativeNanos);
    }
}
