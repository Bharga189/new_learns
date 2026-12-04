import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.invoke.MethodType;
import java.util.Arrays;
import java.util.Random;

import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_INT;
import static java.lang.foreign.ValueLayout.JAVA_LONG;

/**
 * Scenario 3 - upcalls: hand a Java method to C so that C can call back.
 *
 * <p>Real use: event handlers, comparators, progress listeners, allocators and
 * logging hooks of native libraries (libcurl, SQLite, image codecs, GPU drivers...).
 * Here C's {@code qsort} sorts a native int array using a Java comparison method.
 *
 * <p>Take-away: an upcall is not free (roughly tens of nanoseconds each, and it
 * pins a thread), so never put one in a hot inner loop. Compare the timings printed
 * at the end - a C sort driven by Java comparisons loses against {@code Arrays.sort}.
 * Batch the work instead: sort in Java, or ask the library for a bulk API.
 *
 * <p>Run: {@code ./run.sh NativeSort}
 */
public class NativeSort {

    private static final int ELEMENTS = 200_000;

    /**
     * The C side sees: {@code int compare(const void *a, const void *b)}.
     * The pointers point at the elements, so they must be re-interpreted with a size
     * before they can be read - a pointer that came out of native code has size 0.
     */
    static int compareInts(MemorySegment a, MemorySegment b) {
        int x = a.reinterpret(4).get(JAVA_INT, 0);
        int y = b.reinterpret(4).get(JAVA_INT, 0);
        return Integer.compare(x, y);          // cast to int, no subtraction (overflow!)
    }

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();
        SymbolLookup libc = linker.defaultLookup();

        // void qsort(void *base, size_t nmemb, size_t size, int (*compar)(const void *, const void *))
        MethodHandle qsort = linker.downcallHandle(
                libc.find("qsort").orElseThrow(),
                FunctionDescriptor.ofVoid(ADDRESS, JAVA_LONG, JAVA_LONG, ADDRESS));

        int[] values = new Random(42).ints(ELEMENTS).toArray();

        try (Arena arena = Arena.ofConfined()) {
            // ---- the callback: a Java method turned into a C function pointer ----
            MethodHandle compareTarget = MethodHandles.lookup().findStatic(
                    NativeSort.class, "compareInts",
                    MethodType.methodType(int.class, MemorySegment.class, MemorySegment.class));

            // The stub must stay alive as long as C might call it => keep it in this arena.
            MemorySegment compareStub = linker.upcallStub(
                    compareTarget,
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, ADDRESS),
                    arena);

            MemorySegment buffer = arena.allocate((long) values.length * Integer.BYTES);
            MemorySegment.copy(values, 0, buffer, JAVA_INT, 0, values.length);

            long t0 = System.nanoTime();
            qsort.invoke(buffer, (long) values.length, (long) Integer.BYTES, compareStub);
            long nativeSortNanos = System.nanoTime() - t0;

            int[] sortedByC = new int[values.length];
            MemorySegment.copy(buffer, JAVA_INT, 0, sortedByC, 0, values.length);

            long t1 = System.nanoTime();
            Arrays.sort(values);
            long javaSortNanos = System.nanoTime() - t1;

            System.out.printf("qsort with a Java comparator : %6.1f ms%n", nativeSortNanos / 1e6);
            System.out.printf("Arrays.sort (dual pivot)     : %6.1f ms%n", javaSortNanos / 1e6);
            System.out.printf("result identical             : %b%n", Arrays.equals(sortedByC, values));
            System.out.printf("first / median / last        : %d / %d / %d%n",
                    sortedByC[0], sortedByC[sortedByC.length / 2], sortedByC[sortedByC.length - 1]);
        }

        System.out.println("""

                Why is the native sort slower here?
                  Every comparison crossed the boundary: 200k elements ~ 3.4M upcalls.
                  Upcalls are for events that happen occasionally (a row fetched, a file
                  written, a progress tick) - not for millions of tiny calls.
                """);
    }
}
