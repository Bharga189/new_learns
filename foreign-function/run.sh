#!/usr/bin/env bash
# Compile-and-run helper for the FFM examples.
#   ./run.sh HelloNative
#   ./run.sh SqliteDemo
# Any extra arguments are passed to the example.
set -euo pipefail
cd "$(dirname "$0")"

example="${1:?usage: ./run.sh <ExampleName> [args...]}"
shift || true

# --enable-native-access is required for restricted methods (downcalls, upcall stubs,
# library lookup). Without it JDK 22+ prints warnings and later releases refuse to run.
exec java --enable-native-access=ALL-UNNAMED -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -Dstderr.encoding=UTF-8 "${example}.java" "$@"
