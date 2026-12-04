# Java Foreign Function & Memory API (FFM / Project Panama)

Calling native code from Java without JNI: no header generation, no `-Djava.library.path`
gymnastics, no C glue. The API lives in `java.lang.foreign` and is final since **JDK 22**
(everything here was compiled and run on **JDK 26, Windows 11 x64**).

Every example is a single runnable file. `run.sh` adds the flag that restricted methods require:

```bash
cd foreign-function
./run.sh HelloNative                     # requires JDK 22+
java --enable-native-access=ALL-UNNAMED HelloNative.java   # same thing, no helper
```

## Examples

| # | File | Real-time scenario | What it teaches |
|---|------|--------------------|-----------------|
| 1 | `HelloNative.java` | Marshalling strings in and out of C (strlen, toupper) | `SymbolLookup`, `FunctionDescriptor`, `MethodHandle`, `Arena`, UTF-8 / NUL traps |
| 2 | `NativeMemoryOps.java` | Off-heap buffers for codecs, caches, streaming; bulk `memset`/`memcpy` | `Arena.allocate`, `Linker.Option.critical`, throughput vs `System.arraycopy`, bounds + lifetime safety |
| 3 | `NativeSort.java` | Java as a callback for C (comparators, listeners, hooks) | Upcall stubs, `reinterpret` for C pointers, why 3M upcalls are slower than `Arrays.sort` |
| 4 | `ProcessInfo.java` | OS facts the JDK does not expose: page size, uptime, pid, CPU arch | C struct layout with `MemoryLayout`, out-parameters, kernel32 vs libc branching, NULL checks |
| 5 | `SqliteDemo.java` | Query SQLite through the OS-provided library, no JDBC driver | Loading a real library, `sqlite3 **` out-params, row callback, freeing library-owned strings, error path |
| 6 | `NativeLibDemo.java` + `native/nativecalc.c` | Wrapping your team's own C library | End-to-end template: primitives, array + struct out-param, library calling back into Java |
| 7 | `DowncallBench.java` | Choosing FFM vs pure Java for a hot path | Timed downcall patterns (scalar, pointer/memory, bulk) vs Java equivalents; `critical(true)` impact |
| 8 | `UpcallBench.java` | Measuring upcall overhead as work scales | C `qsort` with a Java comparator vs `Arrays.sort` across multiple array sizes, copy+sort median |

Run any of them with `./run.sh <Name>`. Example 6 needs a C compiler first
(`gcc -shared -O2 -o native/nativecalc.dll native/nativecalc.c` on Windows, see the file header);
without it the example prints the build commands and exits cleanly.
Example 5 needs SQLite: `winsqlite3.dll` ships with Windows, Linux/macOS usually have
`libsqlite3`; override with `SQLITE_LIB=/path/to/libsqlite3.so ./run.sh SqliteDemo`.

## The pattern (same 4 steps every time)

```java
Linker linker = Linker.nativeLinker();                       // the platform linker
SymbolLookup lib = linker.defaultLookup();                   // C runtime, or libraryLookup("mylib", arena)

MethodHandle f = linker.downcallHandle(                      // 1 describe 2 get handle
        lib.find("strlen").orElseThrow(),
        FunctionDescriptor.of(JAVA_LONG, ADDRESS));          // 3 C signature

try (Arena arena = Arena.ofConfined()) {                     // 4 own the memory
    MemorySegment s = arena.allocateFrom("hello");           //    freed at close()
    long n = (long) f.invoke(s);                             //    invoke
}
```

## C type → FFM mapping

| C | FFM |
|---|-----|
| `int`, `int32_t` | `JAVA_INT` |
| `long long`, `int64_t` | `JAVA_LONG` |
| `short` / `char` | `JAVA_SHORT` / `JAVA_BYTE` |
| `float` / `double` | `JAVA_FLOAT` / `JAVA_DOUBLE` |
| `size_t`, `ssize_t` | `JAVA_LONG` on LP64/LLP64 (64-bit), `JAVA_INT` on 32-bit |
| pointer, `char *`, `void *`, handle (`sqlite3 *`) | `ADDRESS` (Java side sees `MemorySegment`) |
| `bool` (C99) | `JAVA_BOOLEAN` |
| `struct` | `MemoryLayout.structLayout(...)`, pass as `ADDRESS` |
| `void` return | `FunctionDescriptor.ofVoid(...)` |
| function pointer | `ADDRESS`, filled by `linker.upcallStub(...)` |

Strings: `arena.allocateFrom(String)` produces UTF-8 + NUL; `segment.getString(0)` reads it back.
A pointer returned from native code has **size 0**, so `p.reinterpret(length).getString(0)`
(or `.reinterpret(4).get(JAVA_INT, 0)`) before reading.

## Arenas (memory lifetime, no `free`)

| Arena | Lifetime | Use when |
|-------|----------|----------|
| `Arena.ofConfined()` | current thread, `close()` frees everything | default choice, fastest |
| `Arena.ofShared()` | any thread, `close()` frees | buffers shared with worker threads |
| `Arena.ofAuto()` | freed by the GC | long-lived caches only, non-deterministic |
| `Arena.global()` | until process exit | static constants (never freed) |

Use-after-close throws `IllegalStateException`; out-of-bounds access throws
`IndexOutOfBoundsException`. Upcall stubs and native buffers must stay in an arena that
outlives every call the native code may make.

## Rules of thumb that save debugging time

- Downcalls cost roughly nanoseconds; upcalls cost tens of nanoseconds **each**. Batch instead
  of looping: 200k elements sorted by native `qsort` through a Java comparator is ~4.7x slower
  than `Arrays.sort` (measured here). Use upcalls for events, not for hot loops.
- `Linker.Option.critical(true)` speeds up short, non-blocking calls that never call back into Java.
  Do not use it for anything that blocks or can trigger an upcall.
- `defaultLookup()` covers the C runtime only. OS APIs (`kernel32`, `libc` extras) need
  `SymbolLookup.libraryLookup("kernel32", arena)` / on Unix `libc.find(...)` for most symbols.
- Struct offsets must match the ABI exactly; alignment padding is inserted by `structLayout`,
  so read fields with `layout.byteOffset(groupElement("field"))` instead of hard-coded constants
  (and verify the size: `SYSTEM_INFO` is 48 bytes on x64).
- Symbol names differ across platforms: `_getpid` on Windows vs `getpid` on Unix; UTF-16 `wchar_t`
  on Windows vs UTF-32 on Linux. Branch at runtime.
- Strings allocated by a library must be freed by that library (`sqlite3_free`), not by the arena.
- Start the JVM with `--enable-native-access=ALL-UNNAMED` for unnamed-module code, or
  `--enable-native-access=<module>` for modular code; otherwise you get warnings now and
  a hard failure in future JDKs.

## Results on this machine (JDK 26, Windows 11, 64 GiB RAM)

| Scenario | Output |
|---|---|
| `HelloNative` | `strlen("Héllo, Panama!") = 15` bytes vs `length() = 14` chars; `toupper` applied in place |
| `NativeMemoryOps` | 64 MiB `memset` 5.0 GB/s vs `Arrays.fill` 6.5 GB/s; `memcpy` 6.8 GB/s vs `System.arraycopy` 4.1 GB/s (1.66x) |
| `NativeSort` | native `qsort` + Java comparator 235 ms vs `Arrays.sort` 50 ms, identical results |
| `ProcessInfo` | pid, page size 4096, 56 CPUs, allocation granularity 65536, uptime, `SYSTEM_INFO` = 48 bytes |
| `SqliteDemo` | SQLite 3.53.4 from `C:\Windows\System32\winsqlite3.dll`, three rows via callback, syntax error text freed with `sqlite3_free` |
| `DowncallBench` | scalar downcalls 15-21 ns/op vs Java intrinsics 0.6-14 ns/op; 4 KiB `memchr` 207 ns vs Java scan 3931 ns; 16 MiB critical `memcpy` 12.6 GB/s vs `System.arraycopy` 6.4 GB/s (timed harness, not JMH) |
| `UpcallBench` | `qsort`+Java comparator vs `Arrays.sort` (copy+sort median): 1k 2.31x, 10k 5.76x, 50k 11.90x, 100k 13.77x, 200k 11.74x slower; all outputs matched |
| `NativeLibDemo` | not executed here (no C compiler installed); prints the build command and exits without touching a library |

Numbers move with hardware, JIT state and OS; the point of examples 2 and 3 is that you should
measure instead of assuming native is faster.

## When FFM is the right tool

Good fits: an existing C/C++/Rust/Go library with a plain C API, hardware/SDK access
(GPU, sensors, drivers), OS calls missing from the JDK, avoiding process boundary costs of
`ProcessBuilder`/gRPC for local native work, replacing an old JNI layer.

Bad fits: anything the JDK already does well (`java.nio` file IO, `java.util.zip`, JDBC,
`System.getenv`), tiny calls in a hot loop, or where a pure-Java library exists — native code
trades portability, safety guarantees and startup time for speed.
