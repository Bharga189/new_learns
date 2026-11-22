# Java 8: CompletableFuture – Asynchronous Programming

## Overview
`java.util.concurrent.CompletableFuture`, introduced in Java 8, is a powerful tool for writing non‑blocking, asynchronous code. It extends `Future` by adding methods that accept callbacks (`Consumer`, `Runnable`) and support chaining (`thenApply`, `thenAccept`, `thenCompose`). Multiple `CompletableFuture`s can be combined (`allOf`, `anyOf`).

## Key Concepts
- **Completion**: A `CompletableFuture` becomes "complete" when an asynchronous task finishes or an exception is thrown.
- **Chaining**: Methods like `thenApply`, `thenAccept`, `thenRun` return a new `CompletableFuture`, enabling fluent pipelines.
- **Combining**: `completeOnTimeout`, `orTimeout`, `allOf`, `anyOf` let you coordinate several futures.
- **Exception handling**: `exceptionally`, `whenComplete`, `handle`.
- **Async execution**: `supplyAsync`, `runAsync` execute the task in a `ForkJoinPool` (customizable executor).

## Code Example – Basic async task and chaining

```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class CompletableFutureDemo {
    public static void main(String[] args) throws Exception {
        // A simple asynchronous task that returns a result after a delay
        CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> {
            try { TimeUnit.SECONDS.sleep(1); } catch (InterruptedException e) { throw new RuntimeException(e); }
            return "Hello from async world";
        });

        // Transform the result without blocking
        future.thenApply(result -> result + " (processed)")
              .thenAccept(System.out::println);

        // Wait for completion (for demo purposes; in real code you’d often avoid .get())
        String result = future.get(5, TimeUnit.SECONDS);
        System.out.println("Final result: " + result);
    }
}
```

## Code Example – Combining two independent futures

```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class CombineFuturesDemo {
    public static void main(String throws Exception) {
        // Two independent tasks
        CompletableFuture<String> taskA = CompletableFuture.supplyAsync(() -> "Result A");
        CompletableFuture<String> taskB = CompletableFuture.supplyAsync(() -> "Result B");

        // Run after both complete
        CompletableFuture<String> both = CompletableFuture.allOf(taskA, taskB)
                .thenApply(v -> taskA.get() + " + " + taskB.get());

        System.out.println(both.get(3, TimeUnit.SECONDS)); // Result A + Result B

        // Run if either completes
        CompletableFuture<Object> either = CompletableFuture.anyOf(taskA, taskB);
        System.out.println("Either: " + either.get(3, TimeUnit.SECONDS));
    }
}
```

## Code Example – Exception handling with `exceptionally`

```java
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

public class ExceptionHandlingDemo {
    public static void main(String[] args) throws Exception {
        CompletableFuture<String> future = CompletableFuture.supplyAsync(() -> {
            throw new RuntimeException("Something went wrong");
        });

        // Provide a fallback if the computation throws
        String result = future.exceptionally(ex -> {
            return "Fallback value due to: " + ex.getMessage();
        }).get(3, TimeUnit.SECONDS);

        System.out.println(result); // Fallback value due to: Something went wrong
    }
}
```

## Explanation
- **`supplyAsync(() -> "value")`** starts a new thread (from the default `ForkJoinPool`) and returns a `CompletableFuture` that will eventually hold the returned string.
- **`thenApply`** takes the previous future's result, applies the function, and returns a new `CompletableFuture`. The chain is lazy; the lambda runs only when the prior stage completes.
- **`thenAccept`** runs an action on the result but returns a `CompletableFuture<Void>` (useful for side‑effects like logging).
- **`allOf`** waits for a set of futures to complete; **`anyOf`** completes when any one of the supplied futures completes.
- **`exceptionally`** registers a handler that runs if the future exceptionally completes (i.e., threw an exception). It returns a new future with the fallback value.

## Related Tips
- Prefer structured concurrency (Java Project Lawson / virtual threads in future releases) over deeply nested callbacks; `CompletableFuture` is still useful for legacy or fine‑grained control.
- Avoid mixing blocking `.get()` with async pipelines unless necessary; it defeats the purpose of non‑blocking code.
- Use `orTimeout` or `completeOnTimeout` to enforce time limits and prevent hung futures.
- When using custom executors, supply them: `supplyAsync(task, executor)`.

---
*File: `java-8-completablefuture.md`*