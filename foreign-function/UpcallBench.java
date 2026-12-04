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
 * Upcall benchmark: native qsort calling a Java comparator vs Arrays.sort.
 *
 * <p>An upcall crosses from native code into the JVM for every comparison.
 * qsort does O(n log n) comparisons, so the boundary cost grows with size.
 * This benchmark measures that scaling across several array sizes.
 *
 * <p>Fairness note: both sides sort the same random data and include the copy
 * from source to working buffer in the timed region. The Java side uses
 * {@code Arrays.sort(int[])} (dual-pivot quicksort, no comparator object) —
 * the realistic pure-Java choice — while the native side must use a comparator
 * callback because that is how C qsort works.
 *
 * <p>Run: {@code ./run.sh UpcallBench}
 */
public class UpcallBench {

    private static volatile int sink;

    private static final int WARMUP_ROUNDS = 5;
    private static final int ROUNDS = 11;
    private static final int[] SIZES = {1_000, 10_000, 50_000, 100_000, 200_000};

    /** The C comparator: int compare(const void *a, const void *b). */
    static int compareInts(MemorySegment a, MemorySegment b) {
        return Integer.compare(
                a.reinterpret(JAVA_INT.byteSize()).get(JAVA_INT, 0),
                b.reinterpret(JAVA_INT.byteSize()).get(JAVA_INT, 0));
    }

    @FunctionalInterface
    interface ThrowingRunnable {
        void run() throws Throwable;
    }

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();
        MethodHandle qsort = linker.downcallHandle(
                linker.defaultLookup().find("qsort").orElseThrow(),
                FunctionDescriptor.ofVoid(ADDRESS, JAVA_LONG, JAVA_LONG, ADDRESS));

        System.out.println("FFM upcall benchmark  (JDK " + Runtime.version().feature()
                + ", " + System.getProperty("os.name") + " " + System.getProperty("os.arch") + ")");
        System.out.println("warmup=" + WARMUP_ROUNDS + " rounds, measured=" + ROUNDS + " rounds, median reported");
        System.out.println("Each round: copy unsorted source + sort. Same random data per size.\n");
        System.out.printf("  %8s  %14s  %14s  %8s  %s%n", "size", "qsort+upcall", "Arrays.sort", "ratio", "first/mid/last match");

        try (Arena arena = Arena.ofConfined()) {
            MemorySegment compareStub = linker.upcallStub(
                    MethodHandles.lookup().findStatic(UpcallBench.class, "compareInts",
                            MethodType.methodType(int.class, MemorySegment.class, MemorySegment.class)),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, ADDRESS),
                    arena);

            for (int size : SIZES) {
                benchSize(arena, qsort, compareStub, size);
            }
        }

        System.out.println("\nratio = qsort+upcall / Arrays.sort. >1 means the upcall path is slower.");
        System.out.println("Upcalls cross the native->JVM boundary per comparison (O(n log n) calls),");
        System.out.println("so overhead grows with size. Use upcalls for occasional events, not hot loops.");
    }

    private static void benchSize(Arena arena, MethodHandle qsort, MemorySegment compareStub, int size) throws Throwable {
        int[] source = new int[size];
        Random rnd = new Random(42L + size);
        for (int i = 0; i < size; i++) {
            source[i] = rnd.nextInt();
        }

        MemorySegment nativeSource = arena.allocate((long) size * JAVA_INT.byteSize());
        MemorySegment nativeWork = arena.allocate((long) size * JAVA_INT.byteSize());
        MemorySegment.copy(source, 0, nativeSource, JAVA_INT, 0, size);

        // Correctness check: sort once both ways and compare sample positions.
        int[] checkJava = source.clone();
        Arrays.sort(checkJava);
        MemorySegment.copy(nativeSource, 0, nativeWork, 0, (long) size * JAVA_INT.byteSize());
        qsort.invoke(nativeWork, (long) size, JAVA_INT.byteSize(), compareStub);
        boolean same = checkJava[0] == nativeWork.getAtIndex(JAVA_INT, 0)
                && checkJava[size / 2] == nativeWork.getAtIndex(JAVA_INT, size / 2)
                && checkJava[size - 1] == nativeWork.getAtIndex(JAVA_INT, size - 1);

        double qsortMs = medianMs(() -> {
            MemorySegment.copy(nativeSource, 0, nativeWork, 0, (long) size * JAVA_INT.byteSize());
            qsort.invoke(nativeWork, (long) size, JAVA_INT.byteSize(), compareStub);
            sink = nativeWork.getAtIndex(JAVA_INT, 0);
        });

        int[] javaWork = new int[size];
        double javaMs = medianMs(() -> {
            System.arraycopy(source, 0, javaWork, 0, size);
            Arrays.sort(javaWork);
            sink = javaWork[0];
        });

        System.out.printf("  %,8d  %11.3f ms  %11.3f ms  %7.2fx  %s%n",
                size, qsortMs, javaMs, qsortMs / javaMs, same ? "yes" : "NO");
    }

    private static double medianMs(ThrowingRunnable body) throws Throwable {
        for (int i = 0; i < WARMUP_ROUNDS; i++) {
            body.run();
        }
        double[] samples = new double[ROUNDS];
        for (int i = 0; i < ROUNDS; i++) {
            long t0 = System.nanoTime();
            body.run();
            long t1 = System.nanoTime();
            samples[i] = (t1 - t0) / 1_000_000.0;
        }
        Arrays.sort(samples);
        return samples[samples.length / 2];
    }
}
