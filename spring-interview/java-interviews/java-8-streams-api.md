# Java 8: Streams API

## Overview
The `java.util.Stream` API introduces a functional approach to processing sequences of elements. A Stream is not a data structure; it is a pipeline of operations (intermediate and terminal) that can be applied to a source such as a Collection, array, or I/O resource.

## Key Concepts
- **Intermediate operations** (`filter`, `map`, `sorted`, `limit`, `skip`) return a new Stream; they are lazy.
- **Terminal operations** (`forEach`, `collect`, `reduce`, `count`, `min`, `max`) trigger pipeline execution and produce a result or side‑effect.
- **Streams can be sequential or parallel** (`parallelStream()` or `BaseStream.parallel()`).
- **Optionals** are often used as return types to handle potentially absent values.

## Code Example – Filtering, mapping, and collecting

```java
import java.util.List;
import java.util.Arrays;
import java.util.stream.Collectors;

public class StreamsDemo {
    public static void main(String[] args) {
        List<String> words = List.of("apple", "banana", "cherry", "date", "elderberry");

        // Upper‑case the words longer than 4 characters and collect to a set
        List<String> result = words.stream()
                .filter(w -> w.length() > 4)
                .map(String::toUpperCase)
                .distinct()
                .collect(Collectors.toList());

        System.out.println(result); // [APPLE, BANANA, ELDERBERRY]
    }
}
```

## Code Example – Computing the sum of squares of even numbers

```java
import java.util.List;
import java.util.Arrays;
import java.util.stream.IntStream;

public class SumSquaresDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

        int sum = numbers.stream()
                .filter(n -> n % 2 == 0)          // keep evens
                .map(n -> n * n)                  // square each
                .reduce(0, Integer::sum);         // sum them

        System.out.println("Sum of squares of even numbers: " + sum); // 2^2+4^2+6^2+8^2+10^2 = 220
    }
}
```

## Explanation
- **`.filter(predicate)`**: Keeps only elements matching the predicate; lazy.
- **`.map(mapper)`**: Transforms each element; lazy.
- **`.distinct()`**: Removes duplicates; lazy.
- **`.collect(collector)`**: Terminal operation that accumulates elements into a Collection, String, numeric value, etc.
- **`.reduce(identity, accumulator)`**: Returns an `Optional` (or a value) by folding the stream with an associative operator. Here we supply initial value `0` and `Integer::sum`.

## Parallel Streams
Switching to parallel can improve performance on large data sets, but the order of results may differ and certain operations (e.g., stateful collectors) must be used carefully.

```java
// Parallel version of the same sum‑of‑squares calculation
int parallelSum = numbers.parallelStream()
        .filter(n -> n % 2 == 0)
        .map(n -> n * n)
        .reduce(0, Integer::sum);
```

## Related Tips
- Prefer `Stream` operations over traditional loops when the processing is expressible as a pipeline; it can make code more declarative and easier to parallelize.
- Be mindful of performance: intermediate operations are lazy, but terminal operations iterate the source; avoid infinite streams without a terminator.
- Use `Optional` as a return type when a computation may produce no result, and then apply `.orElse()`, `.orElseGet()`, or `.orElseThrow()`.

---
*File: `java-8-streams-api.md`*