# Java 8: Lambdas and Functional Interfaces

## Overview
Lambdas enable "anonymous" methods to be passed as arguments, treating functionality as a method. They are the backbone of Stream API and many modern Java features. A functional interface is an interface with exactly one abstract method (SAM); lambdas can be assigned to such types.

## Key Concepts
- **Lambda syntax**: `(parameters) -> expression` or `(parameters) -> { statement(s); }`
- **Type inference**: The compiler deduces the target type from the context.
- **Built‑in functional interfaces**: `Predicate`, `Consumer`, `Function`, `Supplier`, `Comparator`.

## Code Example – Using a Lambda with `Comparator`

```java
import java.util.List;
import java.util.Arrays;
import java.util.Comparator;

public class LambdaDemo {
    public static void main(String[] args) {
        List<String> words = Arrays.asList("apple", "banana", "cherry", "date");

        // Sort by length using a lambda
        words.sort((String a, String b) -> Integer.compare(a.length(), b.length()));

        System.out.println(words); // [date, apple, cherry, banana]
    }
}
```

## Code Example – Predicate for filtering

```java
import java.util.List;
import java.util.Arrays;
import java.util.stream.Collectors;
import java.util.function.Predicate;

public class PredicateDemo {
    public static void main(String[] args) {
        List<Integer> numbers = Arrays.asList(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

        // Keep only even numbers
        Predicate<Integer> isEven = n -> n % 2 == 0;
        List<Integer> evens = numbers.stream()
                                      .filter(isEven)
                                      .collect(Collectors.toList());

        System.out.println(evens); // [2, 4, 6, 8, 10]
    }
}
```

## Explanation
- The lambda `(String a, String b) -> Integer.compare(a.length(), b.length())` implements the single abstract method `compare(T o1, T o2)` of `Comparator`.
- The `Predicate<Integer>` lambda `n -> n % 2 == 0` implements `boolean test(T t)`. It is passed to `filter()`, which internally calls `test()` for each element.
- No explicit interface implementation class is needed; the lambda is compiled to an instance of the functional interface.

## Related Tips
- Prefer built‑in functional interfaces from `java.util.function` over creating new SAM interfaces.
- Lambdas can capture effectively final variables from the enclosing scope.
- Method references (`Class::method` or `instance::method`) are a concise way to refer to existing methods; they often replace simple lambdas.

---
*File: `java-8-lambdas-and-functional-interfaces.md`*