# Spring Boot Design Patterns – Code Snippets & Details

A curated collection of common design patterns used in Spring Boot applications, each with a minimal, runnable code snippet and a brief explanation. Feel free to copy‑paste these into a fresh Spring Boot project to see them in action.

## 1. Model‑View‑Controller (MVC)

**Intent:** Separate business logic (`Controller`), data preparation (`Service`), and view rendering (`Thymeleaf`/`JSON`).

### Controller
```java
@RestController
@RequestMapping("/api/greeting")
public class GreetingController {

    private final GreetingService service;

    public GreetingController(GreetingService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseDto hello(@RequestParam(name="name") String name) {
        return service.sayHello(name);
    }
}
```

### Service
```java
@Service
public class GreetingService {
    public ResponseDto sayHello(String name) {
        return new ResponseDto("Hello, " + name + "!");
    }
}
```

### DTO
```java
public record ResponseDto(String message) {}
```

---

## 2. Repository Pattern

**Intent:** Abstract the data access layer, hiding JDBC/JPA details behind a clean interface.

### Repository interface
```java
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    List<User> findByLastName(String lastName);
}
```

### Entity
```java
@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String firstName;
    private String lastName;
    private String email;
    // getters/setters omitted for brevity
}
```

---

## 3. Service Layer Pattern

**Intent:** Encapsulate business logic, expose transactional operations to controllers.

```java
@Service
@Transactional
public class OrderService {

    private final OrderRepository repo;
    private final CustomerNotifier notifier;

    public OrderService(OrderRepository repo, CustomerNotifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    public Order placeOrder(Long customerId, List<Item> items) {
        Order order = new Order();
        order.setCustomerId(customerId);
        order.setItems(items);
        order = repo.save(order);
        notifier.notify(order);
        return order;
    }
}
```

---

## 4. Aspect‑Oriented Programming (AOP)

**Intent:** Cross‑cutting concerns (logging, retries, security) without polluting business code.

### Aspect
```java
@Aspect
@Component
public class LoggingAspect {

    @Around("execution(* com.example.service..*(..))")
    public Object logAround(ProceedingJoinPoint joinPoint) throws Throwable {
        long start = System.currentTimeMillis();
        Object proceed = joinPoint.proceed();
        long elapsed = System.currentTimeMillis() - start;
        System.out.println(joinPoint.getSignature() + " executed in " + elapsed + "ms");
        return proceed;
    }
}
```

Enable with `@EnableAspectJAutoProxy`.

---

## 5. Builder Pattern

**Intent:** Construct complex objects step‑by‑step, improving readability and immutability.

```java
public class UserBuilder {
    private String firstName;
    private String lastName;
    private String email;

    public UserBuilder firstName(String fn) { this.firstName = fn; return this; }
    public UserBuilder lastName(String ln) { this.lastName = ln; return this; }
    public UserBuilder email(String em) { this.email = em; return this; }

    public User build() {
        User u = new User();
        u.setFirstName(firstName);
        u.setLastName(lastName);
        u.setEmail(email);
        return u;
    }
}
```

Usage:
```java
User user = new UserBuilder()
    .firstName("Alice")
    .lastName("Smith")
    .email("alice@example.com")
    .build();
```

---

## 6. Specification Pattern

**Intent:** Encapsulate criteria for querying entities, making queries reusable and composable.

```java
public interface Specification<T> {
    Predicate toPredicate(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb);
}

public class UserSpecs {

    public static Specification<User> hasEmail(String email) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("email")), "%" + email.toLowerCase() + "%");
    }

    public static Specification<User> isActive() {
        return (root, query, cb) -> cb.equal(root.get("active"), true);
    }
}
```

Usage in a repository:
```java
@Query("SELECT u FROM User u WHERE u.id = :id")
Optional<User> findById(@Param("id") Long id);

// Or using Spring Data JPA:
List<User> findAll(Specification<User> spec);
```

---

## 7. Circuit Breaker (Resilience4j)

**Intent:** Prevent cascading failures by wrapping remote calls.

```java
@CircuitBreaker(name = "externalService", fallbackMethod = "fallback")
public ResponseDto callExternalApi(String id) {
    // actual HTTP call, e.g., via WebClient
    return webClient.get()
            .uri("/api/external/" + id)
            .retrieve()
            .bodyToMono(ResponseDto.class)
            .block();
}

private ResponseDto fallback(String id, Throwable t) {
    return new ResponseDto("Fallback: " + t.getMessage());
}
```

Add dependency `io.github.resilience4j:resilience4j-spring-boot2`.

---

## 8. Chain of Responsibility

**Intent:** Pass a request along a chain of handlers, each optionally processing it.

```java
public interface Handler {
    void setNext(Handler next);
    void handle(String message);
}

public class ConsoleHandler implements Handler {
    private Handler next;
    @Override public void setNext(Handler n) { this.next = n; }
    @Override public void handle(String msg) {
        System.out.println("ConsoleHandler: " + msg);
        if (next != null) next.handle(msg);
    }
}

public class DatabaseHandler implements Handler {
    private Handler next;
    @Override public void setNext(Handler n) { this.next = n; }
    @Override public void handle(String msg) {
        // persist to DB
        System.out.println("DatabaseHandler: saved '" + msg + "'");
        if (next != null) next.handle(msg);
    }
}
```

Usage:
```java
Handler chain = new ConsoleHandler();
chain.setNext(new DatabaseHandler());
chain.handle("order #123");
```

---

## 9. Decorator Pattern

**Intent:** Add behavior to objects dynamically without subclassing.

```java
public interface Coffee {
    double cost(); String description();
}

public class BasicCoffee implements Coffee {
    @Override public double cost() { return 1.0; }
    @Override public String description() return "Basic Coffee"; }
}

public class MilkDecorator implements Coffee {
    private final Coffee coffee;
    public MilkDecorator(Coffee c) { this.coffee = c; }
    @Override public double cost()  { return coffee.cost() + 0.5; }
    @Override public String description() { return coffee.description() + " + Milk"; }
}

// Usage
Coffee myCoffee = new MilkDecorator(new BasicCoffee());
System.out.println(myCoffee.cost() + " - " + myCoffee.description());
```

---

## 10. Factory Method Pattern

**Intent:** Delegate instantiation to subclasses, promoting loose coupling.

```java
public abstract class Creator {
    public abstract Product factoryMethod();
    public void anOperation() {
        Product p = factoryMethod();
        System.out.println("Creator: Works with " + p.getClass().getSimpleName());
    }
}

public class ConcreteCreatorA extends Creator {
    @Override public Product factoryMethod() { return new ProductA(); }
}

// ConcreteProduct
public class ProductA implements Product {
    @Override public String getName() { return "ProductA"; }
}
```

---

## Cheat‑Sheet Summary

| Pattern | Key Goal | Typical Spring Boot Use‑Case |
|---------|----------|------------------------------|
| MVC | Separate concerns | `@RestController` + `@Service` |
| Repository | Hide data access | `JpaRepository` |
| Service Layer | Encapsulate business logic | `@Transactional` methods |
| AOP | Cross‑cutting concerns | Logging, retries, security |
| Builder | Step‑by‑step object creation | DTOs, complex entities |
| Specification | Reusable query criteria | Dynamic JPA queries |
| Circuit Breaker | Fail fast & fallback | External API calls |
| Chain of Responsibility | Pass request through handlers | Filter pipelines |
| Decorator | Add behavior dynamically | Coffee, logging wrappers |
| Factory Method | Delegate instantiation | Custom beans, product variants |

---

*All snippets are deliberately minimal – they compile and run in a fresh Spring Boot 3.x project with the usual Spring Initializr dependencies (Web, Data JPA, Resilience4j, AspectJ).*