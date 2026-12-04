import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemoryLayout;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.invoke.MethodHandle;

import static java.lang.foreign.MemoryLayout.PathElement.groupElement;
import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_INT;
import static java.lang.foreign.ValueLayout.JAVA_LONG;
import static java.lang.foreign.ValueLayout.JAVA_SHORT;

/**
 * Scenario 4 - OS level calls: structs, out-parameters and platform differences.
 *
 * <p>Real use: reading page size, uptime, process id, CPU details, environment or
 * hardware counters that the JDK does not expose. These live in the operating system
 * library (kernel32 on Windows, libc on Unix), not in the C runtime the JVM links.
 *
 * <p>Two lessons in one file:
 * <ul>
 *   <li><b>Platform branching</b>: symbol names and even whole functions differ
 *       between Windows and Unix, so ask the OS at runtime.</li>
 *   <li><b>Struct layout</b>: a C struct is just bytes at fixed offsets. Lay it out
 *       with {@link MemoryLayout} and read fields by offset instead of hand-counting.</li>
 * </ul>
 *
 * <p>Run: {@code ./run.sh ProcessInfo}
 */
public class ProcessInfo {

    private static final boolean WINDOWS =
            System.getProperty("os.name").toLowerCase().startsWith("windows");

    /**
     * C declaration from the Windows SDK (64-bit offsets in the comments).
     * <pre>
     * typedef struct _SYSTEM_INFO {
     *   union { DWORD dwOemId; struct { WORD wProcessorArchitecture; WORD wReserved; }; }; // 0
     *   DWORD     dwPageSize;                // 4
     *   LPVOID    lpMinimumApplicationAddress; // 8
     *   LPVOID    lpMaximumApplicationAddress; // 16
     *   DWORD_PTR dwActiveProcessorMask;     // 24
     *   DWORD     dwNumberOfProcessors;      // 32
     *   DWORD     dwProcessorType;           // 36
     *   DWORD     dwAllocationGranularity;   // 40
     *   WORD      wProcessorLevel;           // 44
     *   WORD      wProcessorRevision;        // 46
     * } SYSTEM_INFO;                          // size 48
     * </pre>
     */
    private static final MemoryLayout SYSTEM_INFO = MemoryLayout.structLayout(
            JAVA_SHORT.withName("wProcessorArchitecture"),
            JAVA_SHORT.withName("wReserved"),
            JAVA_INT.withName("dwPageSize"),
            ADDRESS.withName("lpMinimumApplicationAddress"),
            ADDRESS.withName("lpMaximumApplicationAddress"),
            JAVA_LONG.withName("dwActiveProcessorMask"),
            JAVA_INT.withName("dwNumberOfProcessors"),
            JAVA_INT.withName("dwProcessorType"),
            JAVA_INT.withName("dwAllocationGranularity"),
            JAVA_SHORT.withName("wProcessorLevel"),
            JAVA_SHORT.withName("wProcessorRevision")
    ).withName("SYSTEM_INFO");

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();

        try (Arena arena = Arena.ofConfined()) {
            long pid;
            long pageSize;
            long uptimeMillis = -1;
            String arch;
            String osLibrary;

            if (WINDOWS) {
                // ---- Windows: kernel32.dll (NOT covered by defaultLookup) ----
                SymbolLookup kernel32 = SymbolLookup.libraryLookup("kernel32", arena);
                osLibrary = "kernel32.dll";

                // DWORD GetCurrentProcessId(void)
                MethodHandle getCurrentProcessId = linker.downcallHandle(
                        kernel32.find("GetCurrentProcessId").orElseThrow(),
                        FunctionDescriptor.of(JAVA_INT));
                pid = (int) getCurrentProcessId.invoke();

                // void GetSystemInfo(LPSYSTEM_INFO lpSystemInfo)  <- writes into our struct
                MethodHandle getSystemInfo = linker.downcallHandle(
                        kernel32.find("GetSystemInfo").orElseThrow(),
                        FunctionDescriptor.ofVoid(ADDRESS));
                MemorySegment info = arena.allocate(SYSTEM_INFO);
                getSystemInfo.invoke(info);

                pageSize = info.get(JAVA_INT, SYSTEM_INFO.byteOffset(groupElement("dwPageSize")));
                int processors = info.get(JAVA_INT, SYSTEM_INFO.byteOffset(groupElement("dwNumberOfProcessors")));
                int granularity = info.get(JAVA_INT, SYSTEM_INFO.byteOffset(groupElement("dwAllocationGranularity")));
                int architecture = info.get(JAVA_SHORT, SYSTEM_INFO.byteOffset(groupElement("wProcessorArchitecture")))
                        & 0xFFFF;
                arch = switch (architecture) {
                    case 9 -> "x64";
                    case 12 -> "ARM64";
                    case 5 -> "ARM";
                    case 0 -> "x86";
                    default -> "code " + architecture;
                };

                // ULONGLONG GetTickCount64(void) - milliseconds since boot
                MethodHandle getTickCount64 = linker.downcallHandle(
                        kernel32.find("GetTickCount64").orElseThrow(),
                        FunctionDescriptor.of(JAVA_LONG));
                uptimeMillis = (long) getTickCount64.invoke();

                System.out.printf("%-22s %d%n", "process id", pid);
                System.out.printf("%-22s %d bytes%n", "page size", pageSize);
                System.out.printf("%-22s %d%n", "processors", processors);
                System.out.printf("%-22s %d bytes%n", "allocation granularity", granularity);
                System.out.printf("%-22s %s%n", "architecture", arch);
                System.out.printf("%-22s %s%n", "SYSTEM_INFO struct size", SYSTEM_INFO.byteSize() + " bytes");
            } else {
                // ---- Unix: libc, reachable through the default lookup ----
                SymbolLookup libc = linker.defaultLookup();
                osLibrary = WINDOWS ? "kernel32.dll" : System.getProperty("os.name");

                // pid_t getpid(void)
                MethodHandle getpid = linker.downcallHandle(
                        libc.find("getpid").orElseThrow(),
                        FunctionDescriptor.of(JAVA_INT));
                pid = (int) getpid.invoke();

                // int getpagesize(void) - exists on glibc and macOS, avoids _SC_* constants
                MethodHandle getpagesize = linker.downcallHandle(
                        libc.find("getpagesize")
                                .orElseThrow(() -> new UnsatisfiedLinkError("getpagesize (use sysconf(_SC_PAGESIZE) on musl)")),
                        FunctionDescriptor.of(JAVA_INT));
                pageSize = (int) getpagesize.invoke();
                arch = System.getProperty("os.arch");

                System.out.printf("%-22s %d%n", "process id", pid);
                System.out.printf("%-22s %d bytes%n", "page size", pageSize);
                System.out.printf("%-22s %s%n", "architecture", arch);
            }

            long totalMemory = Runtime.getRuntime().maxMemory();
            System.out.printf("%-22s %.1f MiB%n", "JVM max heap", totalMemory / 1024.0 / 1024.0);
            System.out.printf("%-22s %d%n", "available CPUs", Runtime.getRuntime().availableProcessors());
            System.out.printf("%-22s %,d%n", "max heap in OS pages", totalMemory / pageSize);
            if (uptimeMillis >= 0) {
                long totalSeconds = uptimeMillis / 1000;
                System.out.printf("%-22s %dh %02dm %02ds%n", "OS uptime",
                        totalSeconds / 3600, (totalSeconds % 3600) / 60, totalSeconds % 60);
            }
            System.out.println("\nnative library used: " + osLibrary);

            // ---- optional env var read, showing the NULL check pattern --------
            SymbolLookup libc = linker.defaultLookup();
            MethodHandle getenv = linker.downcallHandle(
                    libc.find("getenv").orElseThrow(),
                    FunctionDescriptor.of(ADDRESS, ADDRESS));
            // char *getenv(const char *name) returns NULL when the variable is unset.
            MemorySegment value = (MemorySegment) getenv.invoke(arena.allocateFrom("JAVA_HOME"));
            if (value.address() == 0) {
                System.out.println("JAVA_HOME: not set (NULL was returned)");
            } else {
                // every pointer from native code starts with size 0: reinterpret before reading
                System.out.println("JAVA_HOME: " + value.reinterpret(4096).getString(0));
            }
        }
    }
}
