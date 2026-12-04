import java.lang.foreign.Arena;
import java.lang.foreign.FunctionDescriptor;
import java.lang.foreign.Linker;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.SymbolLookup;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.invoke.MethodType;
import java.nio.file.Files;
import java.nio.file.Path;

import static java.lang.foreign.ValueLayout.ADDRESS;
import static java.lang.foreign.ValueLayout.JAVA_INT;

/**
 * Scenario 5 - drive a real native library: SQLite, with no JDBC driver.
 *
 * <p>Real use: the JDBC driver is not always available (or you want the exact
 * library the OS already ships). SQLite is preinstalled on Windows
 * ({@code winsqlite3.dll}) and on most Linux/macOS machines ({@code libsqlite3}),
 * so it is a perfect FFM target: open a database, run SQL, and receive each row
 * through a Java callback (an upcall, scenario 3, in production form).
 *
 * <p>Points to notice:
 * <ul>
 *   <li>{@code sqlite3_open} returns its handle through an out-parameter
 *       ({@code sqlite3 **ppDb}) - a pointer to a pointer.</li>
 *   <li>{@code sqlite3_exec} takes a C function pointer; our upcall stub is that pointer.</li>
 *   <li>Data handed to the callback is {@code char **}; each entry is read with
 *       {@code reinterpret} and may be NULL.</li>
 *   <li>Any error text the library allocates must go back through
 *       {@code sqlite3_free} - two different memory owners in one call.</li>
 * </ul>
 *
 * <p>Run: {@code ./run.sh SqliteDemo}
 * Override the library if it is not auto-detected: {@code SQLITE_LIB=/path/to/libsqlite3.so ./run.sh SqliteDemo}
 */
public class SqliteDemo {

    private static final boolean WINDOWS =
            System.getProperty("os.name").toLowerCase().startsWith("windows");

    /** C: int onRow(void *arg, int argc, char **argv, char **colNames) */
    static int onRow(MemorySegment arg, int columnCount, MemorySegment values, MemorySegment names) {
        MemorySegment valuePtrs = values.reinterpret(8L * columnCount);
        MemorySegment namePtrs = names.reinterpret(8L * columnCount);
        StringBuilder line = new StringBuilder("  ");
        for (int i = 0; i < columnCount; i++) {
            MemorySegment namePtr = namePtrs.getAtIndex(ADDRESS, i);
            MemorySegment valuePtr = valuePtrs.getAtIndex(ADDRESS, i);
            String name = namePtr.address() == 0 ? "?" : namePtr.reinterpret(1024).getString(0);
            String value = valuePtr.address() == 0 ? "NULL" : valuePtr.reinterpret(1024).getString(0);
            if (i > 0) {
                line.append(" | ");
            }
            line.append(name).append('=').append(value);
        }
        System.out.println(line);
        return 0;                         // returning non-zero would abort the query
    }

    public static void main(String[] args) throws Throwable {
        Linker linker = Linker.nativeLinker();

        try (Arena arena = Arena.ofConfined()) {
            SymbolLookup sqlite = SymbolLookup.libraryLookup(findLibrary(), arena);

            MethodHandle sqlite3Libversion = linker.downcallHandle(
                    sqlite.find("sqlite3_libversion").orElseThrow(),
                    FunctionDescriptor.of(ADDRESS));

            MethodHandle sqlite3Open = linker.downcallHandle(
                    sqlite.find("sqlite3_open").orElseThrow(),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, ADDRESS));

            MethodHandle sqlite3Exec = linker.downcallHandle(
                    sqlite.find("sqlite3_exec").orElseThrow(),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, ADDRESS, ADDRESS, ADDRESS, ADDRESS));

            MethodHandle sqlite3Close = linker.downcallHandle(
                    sqlite.find("sqlite3_close").orElseThrow(),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS));

            MethodHandle sqlite3Free = linker.downcallHandle(
                    sqlite.find("sqlite3_free").orElseThrow(),
                    FunctionDescriptor.ofVoid(ADDRESS));

            // ---- upcall stub: sqlite calls this for every returned row --------
            MemorySegment rowCallback = linker.upcallStub(
                    MethodHandles.lookup().findStatic(
                            SqliteDemo.class, "onRow",
                            MethodType.methodType(int.class, MemorySegment.class, int.class,
                                    MemorySegment.class, MemorySegment.class)),
                    FunctionDescriptor.of(JAVA_INT, ADDRESS, JAVA_INT, ADDRESS, ADDRESS),
                    arena);

            System.out.println("SQLite " + ((MemorySegment) sqlite3Libversion.invoke())
                    .reinterpret(64).getString(0) + " loaded from " + findLibrary());

            // ---- open an in-memory database ----------------------------------
            MemorySegment dbOut = arena.allocate(ADDRESS);
            MemorySegment fileName = arena.allocateFrom(":memory:");
            int rc = (int) sqlite3Open.invoke(fileName, dbOut);
            if (rc != 0) {
                throw new IllegalStateException("sqlite3_open failed with code " + rc);
            }
            MemorySegment db = dbOut.get(ADDRESS, 0);
            try {
                MemorySegment errOut = arena.allocate(ADDRESS);

                // ---- schema + data (one statement at a time) -----------------
                run(sqlite3Exec, db, rowCallback, errOut, arena,
                        "CREATE TABLE dept (id INTEGER PRIMARY KEY, name TEXT, head_count INTEGER)");
                run(sqlite3Exec, db, rowCallback, errOut, arena,
                        "INSERT INTO dept (name, head_count) VALUES ('Platform', 12), ('Payments', 7), ('Data', NULL)");

                // ---- SELECT with a native ORDER BY, handled by C -------------
                System.out.println("\nrows, delivered by the C callback:");
                run(sqlite3Exec, db, rowCallback, errOut, arena,
                        "SELECT id, name, head_count FROM dept ORDER BY head_count DESC NULLS LAST");

                // ---- an error, and the string the library owns --------------
                System.out.println("\nerror handling:");
                int badRc = (int) sqlite3Exec.invoke(db, arena.allocateFrom("SELEC nonsense"),
                        rowCallback, MemorySegment.NULL, errOut);
                MemorySegment errorPtr = errOut.get(ADDRESS, 0);
                if (badRc != 0 && errorPtr.address() != 0) {
                    System.out.println("  rc=" + badRc + " -> " + errorPtr.reinterpret(4096).getString(0));
                    sqlite3Free.invoke(errorPtr);      // we must release what SQLite allocated
                }
            } finally {
                sqlite3Close.invoke(db);               // runs even if a statement above threw
            }
        }
        System.out.println("\ndatabase closed, arena released. No external driver, no JNI glue.");
    }

    private static void run(MethodHandle exec, MemorySegment db, MemorySegment callback,
                            MemorySegment errOut, Arena arena, String sql) throws Throwable {
        int rc = (int) exec.invoke(db, arena.allocateFrom(sql), callback, MemorySegment.NULL, errOut);
        if (rc != 0) {
            MemorySegment errorPtr = errOut.get(ADDRESS, 0);
            String message = errorPtr.address() == 0 ? "code " + rc : errorPtr.reinterpret(4096).getString(0);
            throw new IllegalStateException("SQL failed: " + message);
        }
    }

    /** Finds a usable SQLite shared library, or explains what to install. */
    private static String findLibrary() {
        String override = System.getenv("SQLITE_LIB");
        if (override != null && !override.isBlank()) {
            return override;
        }
        if (WINDOWS) {
            for (String candidate : new String[]{
                    "C:\\Windows\\System32\\winsqlite3.dll",
                    "C:\\Windows\\System32\\sqlite3.dll"}) {
                if (Files.isRegularFile(Path.of(candidate))) {
                    return candidate;
                }
            }
            throw new IllegalStateException("winsqlite3.dll not found - set SQLITE_LIB to your sqlite3.dll");
        }
        return "sqlite3";                  // libsqlite3.so / libsqlite3.dylib from the system search path
    }
}
