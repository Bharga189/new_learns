# Java 10+: Local Variable Type Inference (`var`)

## Overview
`var` is a language feature introduced in Java 10 that allows the compiler to **infer the static type** of a local variable from the initializing expression. It does **not** make the type dynamic or imply `Object`; the variable still has a definite type, and you cannot assign a different type later.

## Key Concepts
- **`var` must be initialized**: the right‑hand side must provide a concrete type that the compiler can determine.
- **Scope**: `var` works for local variables in methods, static initializers, and lambda bodies; not for fields, method parameters, or catch clauses.
- **Readability**: use `var` when the type is obvious or overly verbose (e.g., generic collections, lambda return types). Avoid when the type is not immediately clear.
- **Generated type**: `var x = new ArrayList<String>()` makes `x` an `ArrayList<String>`.

## Code Example – Basic usage

```java
public class VarDemo {
    public static void main(String[] args) {
        // Compiler infers java.util.ArrayList<String>
        var list = new ArrayList<String>();
        list.add("one");
        list.add("two");

        // Compiler infers java.util.Map<String, Integer>
        var map = Map.of("a", 1, "b", 2);
        System.out.println(map.get("a")); // 1

        // var with streams
        var filtered = list.stream()
                .filter(s -> s.length() > 3)
                .toList();

        System.out.println(filtered); // [two]
    }
}
```

## Code Example – var with lambda and method references

```java
import java.util.List;
import java.util.stream.Collectors;

public class VarWithLambda {
    public static void main(String[] args) {
        List<String> names = List.of("Alice", "Bob", "Charlie");

        // Infer the type of the lambda parameter List<String> -> List<String>
        var upper = names.stream()
                .map(name -> name.toUpperCase())
                .collect(Collectors.toList());

        // Equivalent using method reference; var inferred as Collector
        var upper2 = names.stream()
                .map(String::toUpperCase)
                .collect(toList());

        System.out.println(upper);       // [ALICE, BOB, CHARLIE]
        System.out.println(upper2);      // [ALICE, BOB, CHARLIE]
    }
}
```

## Code Example – var in enhanced for‑loop and try‑with‑resources

```java
import java.util.*;

public class VarInLoops {
    public static void main(String[] args) {
        Map<String, Integer> scores = Map.of("Alice", 95, "Bob", 87, "Charlie", 92);

        // Enhanced for‑loop with var
        for (var entry : scores.entrySet()) {
            System.out.println(entry.getKey() + " scored " + entry.getValue());
        }

        // try‑with‑resources (var works since Java 11 for the resource type)
        try (var reader = new java.io.StringReader("hello")) {
            int c;
            while ((c = reader.read()) != -1) {
                System.out.print((char) c);
            }
        }
    }
}
```

## Explanation
- **`var list = new ArrayList<String>();`**: The compiler sees `new ArrayList<String>()` and sets the type of `list` to `ArrayList<String>`. You could also write `ArrayList<String> list = …`; `var` is just syntactic sugar.
- **`var map = Map.of("a", 1, "b", 2);`**: `Map.of` returns `Map<String, Integer>` (immutable); `var` captures that.
- **Method references**: `String::toUpperCase` maps each `String`; the stream's `map` step infers the downstream collector type, and `var` captures the resulting `List<String>`.
- **Try‑with‑resources**: Since Java 11, you can write `try (var x = …)` as long as the resource implements `AutoCloseable` and the type can be inferred.

## Related Tips
- **Do** use `var` to reduce verbosity when the type is evident from the right‑hand side, especially with generic collections, streams, and diamond operator usage.
- **Don't** use `var` when the type is not obvious or when the variable is declared far from its initializer (readability suffers).
- **Don't** use `var` for loop indices when the numeric type matters, e.g., `for (var i = 0; i < n; i++)` is fine, but be cautious with `var i = list.size()` if you later use it as a different numeric type.
- The variable's type is **final**; you cannot reassign `var` to a different type, though you can mutate the object it refers to (e.g., add to a list).

---
*File: `java-10-variable-type-inference-var.md`*