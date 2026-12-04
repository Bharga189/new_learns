import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemoryLayout;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.invoke.MethodType;
import java.nio.file.Files;
import java.nio.file.Path;

import static java.lang.foreign.MemoryLayout.PathElement.groupElement;
import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_INT;
import static java.lang.foreign.ValueLayout.JAVA_LONG;

/**
 * Scenario 6 - your own native library (the end-to-end template).
 *
 * <p>Real use: wrap the C/C++/Rust/Go library your team already ships (or a third
 * party one with a plain C API) and call it from Java with no JNI, no generated
 * glue and no build plugin - only a shared library and this one class.
 *
 * <p>Prerequisite: compile {@code native/nativecalc.c} first, see
 * {@code native/README.md} or the header of the C file:
 * <pre>
 *   gcc -shared -fPIC -O2 -o native/libnativecalc.so native/nativecalc.c     # Linux
 *   gcc -shared -O2 -o native/nativecalc.dll native/nativecalc.c             # Windows (MinGW)
 * </pre>
 *
 * <p>Run: {@code ./run.sh NativeLibDemo}
 */
public class NativeLibDemo {

    /** C: typedef struct { int64_t sum; int64_t min; int64_t max; } stats_t; */
    private static final MemoryLayout STATS = MemoryLayout.structLayout(
            JAVA_LONG.withName("sum"),
            JAVA_LONG.withName("min"),
            JAVA_LONG.withName("max")
    ).withName("stats_t");

    /** C: int triple(int v) - the Java function C will call back. */
    static int triple(int v) {
        return v * 3;
    }

    public static void main(String[] args) throws Throwable {
        Path library = Path.of("native", System.mapLibraryName("nativecalc")).toAbsolutePath();
        if (!Files.isRegularFile(library)) {
            System.out.println("""
                    native library not built yet. Compile it first, then rerun:

                      Windows: gcc -shared -O2 -o native/nativecalc.dll native/nativecalc.c
                      Linux  : gcc -shared -fPIC -O2 -o native/libnativecalc.so native/nativecalc.c
                      macOS  : cc -dynamiclib -O2 -o native/libnativecalc.dylib native/nativecalc.c

                    missing file: """ + " " + library);
            return;
        }

        Linker linker = Linker.nativeLinker();

        try (Arena arena = Arena.ofConfined()) {
            SymbolLookup calc = SymbolLookup.libraryLookup(library, arena);

            // 1. primitives: int64_t calc_add(int64_t a, int64_t b)
            MethodHandle add = linker.downcallHandle(
                    calc.find("calc_add").orElseThrow(),
                    FunctionDescriptor.of(JAVA_LONG, JAVA_LONG, JAVA_LONG));
            System.out.println("calc_add(40, 2) = " + (long) add.invoke(40L, 2L));

            // 2. array in, struct out: the struct is OUR memory, C only writes into it
            MethodHandle stats = linker.downcallHandle(
                    calc.find("calc_stats").orElseThrow(),
                    FunctionDescriptor.ofVoid(ADDRESS, JAVA_LONG, ADDRESS));
            long[] numbers = {7, -3, 42, 11, 0};
            MemorySegment values = arena.allocate((long) numbers.length * Long.BYTES);
            MemorySegment.copy(numbers, 0, values, JAVA_LONG, 0, numbers.length);
            MemorySegment result = arena.allocate(STATS);
            stats.invoke(values, (long) numbers.length, result);

            System.out.printf("calc_stats -> sum=%d min=%d max=%d%n",
                    result.get(JAVA_LONG, STATS.byteOffset(groupElement("sum"))),
                    result.get(JAVA_LONG, STATS.byteOffset(groupElement("min"))),
                    result.get(JAVA_LONG, STATS.byteOffset(groupElement("max"))));

            // 3. the native library calls back into Java
            //    C: int calc_apply(int (*fn)(int), int value)
            MethodHandle apply = linker.downcallHandle(
                    calc.find("calc_apply").orElseThrow(),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, JAVA_INT));
            MemorySegment callback = linker.upcallStub(
                    MethodHandles.lookup().findStatic(NativeLibDemo.class, "triple",
                            MethodType.methodType(int.class, int.class)),
                    FunctionDescriptor.of(JAVA_INT, JAVA_INT),
                    arena);
            System.out.println("calc_apply(triple, 14) = " + (int) apply.invoke(callback, 14));
        }
        System.out.println("Arena closed -> struct and callback stub freed; library handle closed.");
    }
}
