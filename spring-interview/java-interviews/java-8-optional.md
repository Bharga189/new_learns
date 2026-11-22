# Java 8: Optional

## Overview
`java.util.Optional` is a container object which may or may not contain a non‑null value. Its purpose is to reduce the occurrence of `NullPointerException` by making the absence of a value explicit. Optional was introduced in Java 8 to encourage a functional style for handling nullable results.

## Key Concepts
- **`Optional.of(T value)`** – guarantees non‑null; throws `NullPointerException` if value is null.
- **`Optional.ofNullable(T value)`** – may create an empty Optional if value is null.
- **`Optional.empty()`** – creates an empty Optional.
- **`Optional.isPresent()` / `Optional.isEmpty()`** – query if a value is present.
- **`Optional.ifPresent(Consumer)`**, **`Optional.orElse(T)`**, **`Optional.orElseGet(Supplier)`**, **`Optional.orElseThrow(Supplier)`** – ways to retrieve the value or provide a default.
- **`Optional.map(Function)`, `flatMap(Function)`** – functional operations that chain without risking null.

## Code Example – Safe null handling

```java
import java.util.Optional;

public class OptionalDemo {
    // Method that may return null
    public static String findUsername(long id) {
        // Simulate a DB lookup that sometimes returns null
        if (id == 1) return "alice";
        return null;
    }

    public static void main(String[] args) {
        // Using Optional.ofNullable to wrap the potentially null result
        Optional<String> opt = Optional.ofNullable(findUsername(1));

        // 1) ifPresent – execute side‑effect only if value exists
        opt.ifPresent(name -> System.out.println("User: " + name));

        // 2) orElse – provide default if absent
        String name = opt.orElse("unknown");
        System.out.println("Name (or default): " + name);

        // 3) orElseGet – supplier for default
        String fallback = opt.orElseGet(() -> "guest");
        System.out.println("Fallback: " + fallback);

        // 4) orElseThrow – throw custom exception if absent
        try {
            String forced = opt.orElseThrow(() -> new IllegalArgumentException("No user for id"));
            System.out.println("Forced: " + forced);
        } catch (IllegalArgumentException e) {
            System.out.println("Caught: " + e.getMessage());
        }
    }
}
```

## Code Example – Using map and flatMap to chain operations

```java
import java.util.Optional;
import java.util.List;

public class OptionalMapDemo {
    public static void main(String[] args) {
        // Optional String containing a comma‑separated list of scores
        Optional<String> scoresOpt = Optional.of("85,90,78");

        // map: transform the String to a List<Integer> (may return null if absent)
        Optional<List<Integer>> listOpt = scoresOpt.map(scores ->
                List.of(scores.split(",")).stream()
                        .map(Integer::parseInt)
                        .toList());

        // flatMap: if map returns a Optional<List>, flatMap flattens it to List<Integer>
        listOpt.ifPresent(scores -> {
            int sum = scores.stream().reduce(0, Integer::sum);
            System.out.println("Total score: " + sum); // 253
        });
    }
}
```

## Explanation
- **`Optional.ofNullable(findUsername(1))`** safely wraps the possible null. Without it, any subsequent method call could throw `NullPointerException`.
- **`orElse("unknown")`** returns the default string when the Optional is empty; this is useful for simple fall‑backs.
- **`orElseGet(() -> "guest")`** lazily supplies a default, which can be more efficient if the default computation is expensive.
- **`orElseThrow()`** is handy when the absence of a value is exceptional; you can provide a `Supplier<Exception>`.
- **`map`** applies a function that returns a value; if the Optional is empty, the result is also empty (no NPE).
- **`flatMap`** is used when the mapping function itself returns an `Optional` (or a stream), and you want to avoid nested Optionals. It "flattens" one level.

## Related Tips
- Prefer `Optional.ofNullable(input)` when you are unsure whether the value might be null; avoid `Optional.of(null)`.
- Use Optional as a *return type* for methods that may not have a result, but do not use it for method parameters (it adds verbosity without benefit).
- Combine Optional with Stream operations (`stream().findFirst()`) to gracefully handle potentially empty collections.
- Remember that Optional is **not** a replacement for defensive null checks; it is a design aid for APIs that expose potentially absent values.

---
*File: `java-8-optional.md`*