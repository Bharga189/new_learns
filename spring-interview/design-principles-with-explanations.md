# Spring Boot Design Principles – Explanations & Code Examples

A concise reference to the most important design principles that guide clean, maintainable, and scalable Spring Boot applications. Each principle includes a brief description, why it matters, and a minimal code snippet illustrating the "right way" (and sometimes the wrong way).

---

## 1. SOLID

| Letter | precept | What it means for Spring Boot |
|--------|---------|-------------------------------|
| **S**ingle Responsibility | A class should have only one reason to change. | Services own business logic, repositories own data access, controllers only handle HTTP. |
| **O**pen/Closed | Software entities should be open for extension, but closed for modification. | Use new beans or configuration rather than editing existing code; leverage `ApplicationListener` or `@Conditional`. |
| **L**iskov Substitution | Subtypes must be substitutable for their base types. | Spring's `Repository` implementations can be swapped without breaking callers. |
| **I**nterface Segregation | Many specific interfaces are better than one general‑purpose interface. | Prefer fine‑grained interfaces (`OrderRepository`, `CustomerRepository`) over a monolithic `BaseRepository`. |
| **D**ependency Inversion | Depend on abstractions, not concretions. | Inject interfaces (`UserRepository`) not implementations; `@Lazy` when needed to break cycles. |

### Example – Dependency Inversion (good)

```java
@Service
public class UserService {
    private final UserRepository repository; // interface

    public UserService(UserRepository repository) {
        this.repository = repository;
    }
    // …
}
```

### Example – Dependency Violation (bad)

```java
@Service
public class UserService {
    private final JpaRepositoryImpl repository; // concrete class

    public UserService() {
        this.repository = new JpaRepositoryImpl(); // hard‑wired dependency
    }
}
```

---

## 2. KISS – Keep It Simple, Stupid

**Principle:** Simpler solutions are easier to understand, test, and maintain.

* **Do:** Write straightforward `@Service` methods, small controllers, and minimal configuration.
* **Don't:** Over‑engineer with multiple layers, unnecessary patterns, or excessive abstraction when a simple method suffices.

### Example – KISS service

```java
@Service
public class ProductService {
    private final ProductRepository repo;

    public ProductService(ProductRepository repo) {
        this.repo = repo;
    }

    public Optional<Product> findById(Long id) {
        return repo.findById(id); // one‑liner, no extra wrapper
    }
}
```

---

## 3. YAGNI – You Ain't Gonna Need It

**Principle:** Don't add functionality until it's actually required.

* **Do:** Start with the minimal set of fields, endpoints, and configs. Add new features only when a real need appears.
* **Don't:** Build "future‑proof" infrastructure (e.g., full event‑driven architecture, multiple database shards) that isn't needed yet.

---

## 4. DRY – Don't Repeat Yourself

**Principle:** Every piece of knowledge must have a single, unambiguous, authoritative representation within a system.

* **Do:** Centralize repetitive logic in a utility class, a base service, or a `HandlerMethodArgumentResolver`.
* **Don't:** Duplicate validation, mapping, or SQL queries across controllers and services.

### Example – Centralized validation

```java
@Constraint(validatedBy = ValidEmail.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface ValidEmail {
    String message() default "Invalid e‑mail format";
    Class<?>[] groups() {};
    Class<? extends Payload>[] payload() {};
}
```

Implement the validator once and reuse the annotation everywhere.

---

## 5. Law of Demeter (Principle of Least Knowledge)

**Principle:** A method should only talk to its immediate friends; avoid chaining deep object graphs.

* **Do:** Use DTOs or projection views to expose only needed data.
* **Don't:** Write `user.getAddress().getCity().getPostalCode()` in business code; instead, fetch the postal code in a repository method or a dedicated service method.

### Example – Lawful code

```java
public record UserDto(String name, String city) {}

public UserDto getUserCity(Long id) {
    return repository.findById(id)
            .map(u -> new UserDto(u.getName(), u.getAddress().getCity()))
            .orElse(null);
}
```

---

## 6. Composition Over Inheritance

**Principle:** Favor composing objects from small, reusable components rather than deep inheritance hierarchies.

* **Do:** Use Spring beans, `Composition` via method injection, or `ObjectMapper` composition.
* **Don't:** Create deep class hierarchies solely for code reuse; it leads to fragile base‑class problems.

### Example – Composition

```java
@Service
public class OrderProcessor {
    private final EmailService emailService;
    private final NotificationService notificationService;

    public OrderProcessor(EmailService emailService, NotificationService notificationService) {
        this.emailService = emailService;
        this.notificationService = notificationService;
    }

    public void process(Order order) {
        // compose behavior at runtime
        emailService.send(order);
        notificationService.send(order);
    }
}
```

---

## 7. Prefer Immutable Objects

**Principle:** Objects whose state cannot be modified after creation are easier to reason about and thread‑safe.

* **Do:** Use `record` (Java 16+) or builder‑based immutable classes for DTOs and value objects.
* **Don't:** Expose setters that mutate domain state unexpectedly.

### Example – Immutable DTO

```java
public record OrderDto(Long id, String customer, List<String> items) {}
```

---

## 8. Explicit Dependencies

**Principle:** Make every dependency visible, typically through constructor injection.

* **Do:** `@ConstructorBinding` or constructor injection in services.
* **Don't:** Use `@Autowired` on fields or setters when the dependency graph becomes opaque.

### Example – Explicit injection

```java
@Service
public class CustomerService {
    private final CustomerRepository repo;
    private final EmailService emailService;

    @Autowired
    public CustomerService(CustomerRepository repo, EmailService emailService) {
        this.repo = repo;
        this.emailService = emailService;
    }
}
```

---

## 9. Fail Fast

**Principle:** Detect and report errors as early as possible, preferably at startup.

* **Do:** Use `@Valid` on method parameters, `@NotNull` constraints, and `Preconditions.checkNotNull`.
* **Don't:** Swallow exceptions or defer validation to runtime far from the source.

### Example – Fail fast with `@Valid`

```java
@PostMapping("/users")
public UserDto create(@Valid @RequestBody UserCreateDto dto) {
    // validation happens before method body executes
    return service.create(dto);
}
```

---

## 10. Testability First

**Principle:** Write tests before (or concurrently with) production code; design code to be easily unit‑testable.

* **Do:** Use constructor injection, avoid static calls, mock external collaborators with Mockito.
* **Don't:** Embed business logic in controllers or use `Thread.sleep` / singleton state that cannot be reset between tests.

### Example – Test‑friendly service

```java
@SpringBootTest
class UserServiceTest {

    @MockBean UserRepository repo;
    @InjectMocks UserService service;

    @Test void shouldReturnUserWhenExists() {
        when(repo.findById(1L)).thenReturn(Optional.of(new User()));
        assertThat(service.getById(1L)).isPresent();
    }
}
```

---

## Quick Reference Cheat‑Sheet

| Principle | Core Idea | Typical Spring‑Boot Action |
|-----------|-----------|----------------------------|
| **SOLID** | 5 design precepts | Constructor injection, fine‑grained repos |
| **KISS** | Simplicity | Small services, minimal config |
| **YAGNI** | No premature features | Build only what's needed |
| **DRY** | Single source of truth | Central utilities, shared validators |
| **Law of Demeter** | Limited knowledge | DTOs/projections, repo methods |
| **Composition > Inheritance** | Build from pieces | Bean composition, strategy pattern |
| **Immutable Objects** | No after‑creation mutation | `record` DTOs, final fields |
| **Explicit Dependencies** | Visible wiring | Constructor `@Autowired` |
| **Fail Fast** | Early error detection | `@Valid`, `Preconditions` |
| **Testability First** | Easy unit testing | Mock beans, constructor injection |

---

*All snippets compile against Spring Boot 3.x. Copy them into a fresh project (Spring Initializr → Web, JPA, Testcontainers, Resilience4j, etc.) to see the principles in action.*