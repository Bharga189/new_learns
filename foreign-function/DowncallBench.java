import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.foreign.ValueLayout;
import java.lang.invoke.MethodHandle;
import java.util.Arrays;

import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_BYTE;
import static java.lang.foreign.ValueLayout.JAVA_DOUBLE;
import static java.lang.foreign.ValueLayout.JAVA_INT;
import static java.lang.foreign.ValueLayout.JAVA_LONG;

/**
 * Timed micro-benchmark: FFM downcall patterns vs Java equivalents.
 *
 * <p>This is a small harness (warmup + measured rounds, median reported), not JMH.
 * It is meant to show the shape of costs: trivial downcalls have overhead, bulk
 * memory calls can win, and {@code Linker.Option.critical(true)} helps short
 * non-blocking calls that never upcall into Java.
 *
 * <p>Run: {@code ./run.sh DowncallBench}
 *
 * <p>Numbers vary by CPU, JDK, OS and load. Read the ratios, not the absolutes.
 */
public class DowncallBench {

    /** Prevents dead-code elimination without adding measurable work. */
    private static volatile long sinkLong;
    private static volatile double sinkDouble;
    private static volatile int sinkInt;

    private static final int WARMUP_ROUNDS = 5;
    private static final int ROUNDS = 11;         // odd -> median is easy

    @FunctionalInterface
    interface ThrowingRunnable {
        void run() throws Throwable;
    }

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();
        SymbolLookup libc = linker.defaultLookup();

        System.out.println("FFM downcall benchmark  (JDK " + Runtime.version().feature()
                + ", " + System.getProperty("os.name") + " " + System.getProperty("os.arch") + ")");
        System.out.println("warmup=" + WARMUP_ROUNDS + " rounds, measured=" + ROUNDS + " rounds, median reported");
        System.out.println();

        try (Arena arena = Arena.ofConfined()) {
            benchMath(linker, libc);
            benchStringAndCompare(linker, libc, arena);
            benchBulkMemory(linker, libc, arena);
        }
    }

    // ---------------------------------------------------------------------
    // 1. Small scalar calls: downcall overhead is the whole story.
    // ---------------------------------------------------------------------
    private static void benchMath(Linker linker, SymbolLookup libc) throws Throwable {
        System.out.println("== scalar downcalls (nanoseconds / op, lower is better) ==");

        MethodHandle llabs = linker.downcallHandle(
                libc.find("llabs").orElseThrow(),
                FunctionDescriptor.of(JAVA_LONG, JAVA_LONG));
        MethodHandle sqrt = linker.downcallHandle(
                libc.find("sqrt").orElseThrow(),
                FunctionDescriptor.of(JAVA_DOUBLE, JAVA_DOUBLE));
        MethodHandle sin = linker.downcallHandle(
                libc.find("sin").orElseThrow(),
                FunctionDescriptor.of(JAVA_DOUBLE, JAVA_DOUBLE));

        final int ops = 2_000_000;

        report("llabs(long)   FFM downcall", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                s += (long) llabs.invoke((long) (i - ops / 2));
            }
            sinkLong = s;
        }));
        report("Math.abs(long) Java       ", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                s += Math.abs((long) (i - ops / 2));
            }
            sinkLong = s;
        }));

        report("sqrt(double)  FFM downcall", nsPerOp(ops, () -> {
            double s = 0;
            for (int i = 1; i <= ops; i++) {
                s += (double) sqrt.invoke((double) i);
            }
            sinkDouble = s;
        }));
        report("Math.sqrt      Java       ", nsPerOp(ops, () -> {
            double s = 0;
            for (int i = 1; i <= ops; i++) {
                s += Math.sqrt((double) i);
            }
            sinkDouble = s;
        }));

        report("sin(double)   FFM downcall", nsPerOp(ops / 2, () -> {
            double s = 0;
            int n = ops / 2;
            for (int i = 1; i <= n; i++) {
                s += (double) sin.invoke(i * 0.0001);
            }
            sinkDouble = s;
        }));
        report("Math.sin       Java       ", nsPerOp(ops / 2, () -> {
            double s = 0;
            int n = ops / 2;
            for (int i = 1; i <= n; i++) {
                s += Math.sin(i * 0.0001);
            }
            sinkDouble = s;
        }));
        System.out.println("  note: Java Math intrinsics/JIT win heavily on tiny scalar calls; use FFM for");
        System.out.println("        work the JDK does not expose, not to replace Math.abs/sqrt.\n");
    }

    // ---------------------------------------------------------------------
    // 2. Pointer-shaped calls: compare same data, different crossing cost.
    // ---------------------------------------------------------------------
    private static void benchStringAndCompare(Linker linker, SymbolLookup libc, Arena arena) throws Throwable {
        System.out.println("== pointer / memory-shape downcalls ==");

        MethodHandle strlen = linker.downcallHandle(
                libc.find("strlen").orElseThrow(),
                FunctionDescriptor.of(JAVA_LONG, ADDRESS));
        MethodHandle memcmp = linker.downcallHandle(
                libc.find("memcmp").orElseThrow(),
                FunctionDescriptor.of(JAVA_INT, ADDRESS, ADDRESS, JAVA_LONG));
        MethodHandle memchr = linker.downcallHandle(
                libc.find("memchr").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, JAVA_INT, JAVA_LONG));

        // Pre-allocate: no allocation inside the measured loop.
        byte[] payload = new byte[4096];
        for (int i = 0; i < payload.length - 1; i++) {
            payload[i] = (byte) ('a' + (i % 23));
        }
        payload[payload.length - 1] = 0; // NUL terminator for strlen
        MemorySegment cString = arena.allocate(payload.length);
        MemorySegment.copy(payload, 0, cString, JAVA_BYTE, 0, payload.length);

        byte[] payload2 = payload.clone();
        payload2[payload2.length / 2] ^= 1; // one-byte difference in the middle
        MemorySegment segA = arena.allocate(payload.length);
        MemorySegment segB = arena.allocate(payload.length);
        MemorySegment.copy(payload, 0, segA, JAVA_BYTE, 0, payload.length);
        MemorySegment.copy(payload2, 0, segB, JAVA_BYTE, 0, payload.length);

        final int ops = 500_000;
        final long len = payload.length;

        report("strlen        FFM downcall", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                s += (long) strlen.invoke(cString);
            }
            sinkLong = s;
        }));
        report("strlen        Java loop   ", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                int n = 0;
                while (cString.get(JAVA_BYTE, n) != 0) {
                    n++;
                }
                s += n;
            }
            sinkLong = s;
        }));

        report("memcmp 4 KiB  FFM downcall", nsPerOp(ops, () -> {
            int s = 0;
            for (int i = 0; i < ops; i++) {
                s += (int) memcmp.invoke(segA, segB, len);
            }
            sinkInt = s;
        }));
        report("mismatch 4KiB MemorySegment", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                s += segA.mismatch(segB);
            }
            sinkLong = s;
        }));

        int needle = 0x01; // not present in payload: forces a full 4 KiB scan on both sides
        report("memchr 4 KiB  FFM downcall", nsPerOp(ops, () -> {
            long s = 0;
            for (int i = 0; i < ops; i++) {
                MemorySegment found = (MemorySegment) memchr.invoke(cString, needle, len);
                s += found.address(); // 0 when not found
            }
            sinkLong = s;
        }));
        report("memchr 4 KiB  Java scan   ", nsPerOp(ops, () -> {
            long s = 0;
            byte b = (byte) needle;
            for (int i = 0; i < ops; i++) {
                int idx = -1;
                for (int j = 0; j < len; j++) {
                    if (cString.get(JAVA_BYTE, j) == b) {
                        idx = j;
                        break;
                    }
                }
                s += idx;
            }
            sinkLong = s;
        }));
        System.out.println();
    }

    // ---------------------------------------------------------------------
    // 3. Bulk calls: the native side does real work, overhead is amortized.
    // ---------------------------------------------------------------------
    private static void benchBulkMemory(Linker linker, SymbolLookup libc, Arena arena) throws Throwable {
        System.out.println("== bulk memory (GB/s, higher is better) ==");

        final int size = 16 * 1024 * 1024; // 16 MiB: large enough to matter, small enough to be quick
        final int reps = 48;

        MethodHandle memset = linker.downcallHandle(
                libc.find("memset").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, JAVA_INT, JAVA_LONG));
        MethodHandle memsetCritical = linker.downcallHandle(
                libc.find("memset").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, JAVA_INT, JAVA_LONG),
                Linker.Option.critical(true));
        MethodHandle memcpy = linker.downcallHandle(
                libc.find("memcpy").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, ADDRESS, JAVA_LONG));
        MethodHandle memcpyCritical = linker.downcallHandle(
                libc.find("memcpy").orElseThrow(),
                FunctionDescriptor.of(ADDRESS, ADDRESS, ADDRESS, JAVA_LONG),
                Linker.Option.critical(true));

        MemorySegment src = arena.allocate(size, 64);
        MemorySegment dst = arena.allocate(size, 64);
        byte[] srcArr = new byte[size];
        byte[] dstArr = new byte[size];
        Arrays.fill(srcArr, (byte) 7);
        MemorySegment.copy(srcArr, 0, src, JAVA_BYTE, 0, size);

        reportBulk("memset 16MiB  FFM normal  ", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                sinkLong = ((MemorySegment) memset.invoke(dst, i & 0xFF, (long) size)).address();
            }
        });
        reportBulk("memset 16MiB  FFM critical", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                sinkLong = ((MemorySegment) memsetCritical.invoke(dst, i & 0xFF, (long) size)).address();
            }
        });
        reportBulk("fill   16MiB  Arrays.fill ", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                Arrays.fill(dstArr, (byte) (i & 0xFF));
            }
            sinkInt = dstArr[0];
        });
        reportBulk("fill   16MiB  Segment.fill", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                dst.fill((byte) (i & 0xFF));
            }
            sinkInt = dst.get(JAVA_BYTE, 0);
        });

        reportBulk("memcpy 16MiB  FFM normal  ", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                sinkLong = ((MemorySegment) memcpy.invoke(dst, src, (long) size)).address();
            }
        });
        reportBulk("memcpy 16MiB  FFM critical", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                sinkLong = ((MemorySegment) memcpyCritical.invoke(dst, src, (long) size)).address();
            }
        });
        reportBulk("copy   16MiB  System.arraycopy", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                System.arraycopy(srcArr, 0, dstArr, 0, size);
            }
            sinkInt = dstArr[0];
        });
        reportBulk("copy   16MiB  Segment.copy", size, reps, () -> {
            for (int i = 0; i < reps; i++) {
                MemorySegment.copy(src, 0, dst, 0, size);
            }
            sinkInt = dst.get(JAVA_BYTE, 0);
        });

        System.out.println("  note: critical(true) skips some Java<->native transition work; only safe for");
        System.out.println("        short, non-blocking calls that will not call back into Java.\n");
    }

    // ---------------------------------------------------------------------
    // Harness
    // ---------------------------------------------------------------------
    private static double nsPerOp(int ops, ThrowingRunnable body) throws Throwable {
        for (int i = 0; i < WARMUP_ROUNDS; i++) {
            body.run();
        }
        double[] samples = new double[ROUNDS];
        for (int i = 0; i < ROUNDS; i++) {
            long t0 = System.nanoTime();
            body.run();
            long t1 = System.nanoTime();
            samples[i] = (double) (t1 - t0) / ops;
        }
        Arrays.sort(samples);
        return samples[samples.length / 2]; // median
    }

    private static double gbPerSec(int bytes, int reps, ThrowingRunnable body) throws Throwable {
        for (int i = 0; i < WARMUP_ROUNDS; i++) {
            body.run();
        }
        double[] samples = new double[ROUNDS];
        double totalBytes = (double) bytes * reps;
        for (int i = 0; i < ROUNDS; i++) {
            long t0 = System.nanoTime();
            body.run();
            long t1 = System.nanoTime();
            double seconds = (t1 - t0) / 1_000_000_000.0;
            samples[i] = (totalBytes / (1024.0 * 1024.0 * 1024.0)) / seconds;
        }
        Arrays.sort(samples);
        return samples[samples.length / 2];
    }

    private static void report(String label, double nsPerOp) {
        System.out.printf("  %-28s %8.2f ns/op%n", label, nsPerOp);
    }

    private static void reportBulk(String label, int bytes, int reps, ThrowingRunnable body) throws Throwable {
        double gbps = gbPerSec(bytes, reps, body);
        System.out.printf("  %-28s %8.2f GB/s%n", label, gbps);
    }
}
