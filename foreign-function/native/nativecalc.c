/*
 * A deliberately tiny C library to demonstrate the patterns every real
 * integration needs: primitives, arrays, an out-parameter struct and a
 * callback into Java.
 *
 * Build (from the foreign-function folder):
 *   Windows (MinGW-w64):  gcc -shared -O2 -o native/nativecalc.dll native/nativecalc.c
 *   Linux:                gcc -shared -fPIC -O2 -o native/libnativecalc.so native/nativecalc.c
 *   macOS:                cc -dynamiclib -O2 -o native/libnativecalc.dylib native/nativecalc.c
 *
 * The compiler must use the same architecture as the JVM (64-bit here).
 */
#include <stdint.h>
#include <stddef.h>

/* Result written back through a pointer - the classic "out parameter". */
typedef struct {
    int64_t sum;
    int64_t min;
    int64_t max;
} stats_t;

/* 1. plain primitives */
int64_t calc_add(int64_t a, int64_t b) {
    return a + b;
}

/* 2. array in, struct out: caller allocates the struct, callee fills it */
void calc_stats(const int64_t *values, size_t count, stats_t *out) {
    if (values == NULL || out == NULL || count == 0) {
        return;
    }
    int64_t sum = 0;
    int64_t min = values[0];
    int64_t max = values[0];
    for (size_t i = 0; i < count; i++) {
        int64_t v = values[i];
        sum += v;
        if (v < min) min = v;
        if (v > max) max = v;
    }
    out->sum = sum;
    out->min = min;
    out->max = max;
}

/* 3. the library calls back into the host: a Java upcall arrives here */
int calc_apply(int (*fn)(int), int value) {
    if (fn == NULL) {
        return -1;
    }
    return fn(value);
}
