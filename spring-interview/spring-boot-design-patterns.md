# Spring Boot Design Patterns – Overview, Examples & Code Snippets

Spring Boot embraces several well‑known design patterns that help you build
maintainable, testable, and scalable applications. Below are the most common
patterns, a short description, a typical use‑case, and a minimal runnable code
snippet for each.

--- 

## 1️⃣ Model‑View‑Controller (MVC)

**Purpose** – Separates concerns: the *Model* holds data, the *View* renders
it, and the *Controller* handles incoming HTTP requests and coordinates the
other two.

**When to use** – Traditional web applications (Thymeleaf, JSP, JSON APIs).

**Key Spring‑Boot components**

| Component | Role |
|-----------|------|
| `@RestController` / `@Controller` | Handles requests, returns view or JSON |
| `@ModelAttribute` | Binds request parameters to a POJO |
| `ViewResolver` (e.g., `ThymeleafViewResolver`) | Resolves view names |

**Code snippet – REST controller (JSON API)**

```java
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserDto> getAll() {
        return userService.findAll().stream()
                .map(UserDto::fromEntity)
                .collect(Collectors.toList());
    }

    @PostMapping
    public UserDto create(@RequestBody UserCreateCmd cmd) {
        return UserDto.fromEntity(userService.save(UserEntity.fromCmd(cmd)));
    }
}
```

**Code snippet – Thymeleaf view controller**

```java
@Controller
public class WebController {

    @GetMapping("/")
    public String home(Model model) {
        model.addAttribute("msg", "Hello Spring Boot!");
        return "index"; // resolves to src/main/resources/templates/index.html
    }
}
```

--- 

## 2️⃣ Repository Pattern

**Purpose** – Abstracts the data‑access layer so business code works with a
clean API (`save`, `findById`, `delete`) without knowing JDBC/ JPA details.

**When to use** – Any application that persists entities.

**Key Spring‑Boot components**

| Component | Role |
|-----------|------|
| `JpaRepository` / `CrudRepository` | Provides out‑of‑the‑box CRUD |
| `@Repository` | Marks the interface as a Spring component |
| Custom query methods (`findByName`) | Auto‑generated from method name |

**Code snippet – User repository**

```java
@Repository
public interface UserRepository extends JpaRepository<UserEntity, Long> {

    // Auto‑generated query: SELECT * FROM user WHERE name = ?1
    Optional<UserEntity> findByName(String name);

    // Custom @Query if needed
    @Query("SELECT u FROM UserEntity u WHERE u.email = ?1")
    Optional<UserEntity> findByEmail(String email);
}
```

**Code snippet – Service using the repository**

```java
@Service
public class UserService {

    private final UserRepository repo;

    public UserService(UserRepository repo) {
        this.repo = repo;
    }

    public UserDto getById(Long id) {
        return repo.findById(id)
                .map(UserDto::fromEntity)
                .orElseThrow(() -> new EntityNotFoundException(id));
    }
}
```

--- 

## 3️⃣ Service Layer Pattern

**Purpose** – Encapsulates business logic, orchestrates repositories, and
exposes a transactional API to controllers or other services.

**When to use** – Medium‑to‑large applications where you want to keep
controllers thin and test business rules in isolation.

**Key Spring‑Boot components**

| Component | Role |
|-----------|------|
| `@Service` | Marks the class as a Spring service bean |
| `@Transactional` | Ensures atomicity of the method |
| DTOs / Commands | Transfer data between layers |

**Code snippet – Transactional service**

```java
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository repository;
    private final EmailNotifier notifier;

    @Transactional // atomic across repo + notifier
    public OrderDto placeOrder(Long userId, CartItem... items) {
        UserEntity user = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException(userId));

        OrderEntity order = orderRepository.save(new OrderEntity(user, items));
        // send email outside the DB transaction (best‑effort)
        notifier.sendOrderConfirmation(user, OrderDto.fromEntity(order));
        return OrderDto.fromEntity(order);
    }
}
```

--- 

## 4️⃣ Front‑Controller Pattern (DispatcherServlet)

**Purpose** – A single servlet (`DispatcherServlet`) intercepts every HTTP request
and forwards it to the appropriate handler (@Controller / @RestController).
All request‑processing plumbing (handler mapping, view resolution, exception
handling) goes through it.

**When to use** – Default Spring Boot web behaviour; no extra code needed.

**Key points**

* `spring.webflux` or `spring.mvc` configures the dispatcher.
* `@EnableWebMvc` or `WebMvcConfigurer` can customize behaviour.
* Filters & interceptors can be plugged in for cross‑cutting concerns.

--- 

## 5️⃣ Aspect‑Oriented Programming (AOP)

**Purpose** – Decouple cross‑cutting concerns (logging, security, retries,
metrics) from core business code. Spring AOP uses proxy‑based weaving at
runtime.

**When to use** – Any time you have repeated code across many methods/classes.

**Key Spring‑Boot annotations**

| Annotation | What it does |
|------------|--------------|
| `@Aspect` | Marks a class as an aspect |
| `@Before`, `@After`, `@Around` | Define pointcut advice |
| `@EnableAspectJAutoProxy` | Activates Spring AOP |

**Code snippet – Logging around service methods**

```java
@Aspect
@Component
public class LoggingAspect {

    private final Logger log = LoggerFactory.getLogger(getClass());

    @Around("execution(* com.example.service..*(..))")
    public Object logAround(ProceedingJoinPoint pjp) throws Throwable {
        log.info("Entering {} with args {}", pjp.getSignature(), pjp.getArgs());
        Object proceed = pjp.proceed();
        log.info("Exiting {} with result {}", pjp.getSignature(), proceed);
        return proceed;
    }
}
```

Enable with `spring.aop.proxy-target-class=true` if you need CGLIB proxies.

--- 

## 6️⃣ Builder Pattern

**Purpose** – Constructs complex objects step‑by‑step, improving readability and
immutability.

**When to use** – DTOs, command objects, or any object with many optional
fields.

**Code snippet – UserCreateCmd builder**

```java
@Getter
@Builder(toBuilder = true) // Lombok builder
public class UserCreateCmd {
    private String firstName;
    private String lastName;
    private String email;
    private LocalDate dateOfBirth;
    private List<String> phoneNumbers; // empty list if null
}

// Usage
UserCreateCmd cmd = UserCreateCmd.builder()
        .firstName("Alice")
        .lastName("Smith")
        .email("alice@example.com")
        .build();
```

--- 

## 7️⃣ Specification Pattern (JPA)

**Purpose** – Encapsulate complex `WHERE` clauses as reusable, composable
objects. Often combined with `CriteriaBuilder`.

**When to use** – Search/filter endpoints where criteria vary dynamically.

**Code snippet – UserSpecification**

```java
public interface UserSpecification {
    Predicate toPredicate(Root<UserEntity> root, CriteriaQuery<?> query,
                          CriteriaBuilder cb);

    static UserSpecification nameLike(String pattern) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + pattern.toLowerCase() + "%");
    }

    static UserSpecification email(String exact) {
        return (root, query, cb) -> cb.equal(root.get("email"), exact);
    }
}

// Usage in a service
public List<UserDto> findUsers(String nameFilter, String email) {
    Specification<UserEntity> spec = Specification.where(
            UserSpecification.nameLike(nameFilter))
            .and(UserSpecification.email(email));
    return repo.findAll(spec).stream()
            .map(UserDto::fromEntity)
            .collect(toList());
}
```

--- 

## 8️⃣ Circuit Breaker Pattern (Resilience4j)

**Purpose** – Prevent cascading failures when a downstream service is slow or
unavailable. Falls back to a default response or an alternative path.

**When to use** – Microservices calling external APIs, databases, or other
services.

**Key Spring‑Boot starter**

```xml
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot2</artifactId>
</dependency>
```

**Code snippet – Annotated fallback**

```java
@CircuitBreaker(name = "userService", fallbackMethod = "userFallback")
@GetMapping("/{id}")
public ResponseEntity<UserDto> getUser(@PathVariable Long id) {
    return ResponseEntity.ok(userService.get(id));
}

// Fallback method (must have same signature)
private ResponseEntity<UserDto> userFallback(Long id, Throwable throwable) {
    log.warn("Circuit breaker triggered for user {}: {}", id, throwable.getMessage());
    return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
            .body(UserDto.builder().id(id).build());
}
```

--- 

## 9️⃣ Chain of Responsibility (Handler Interceptors)

**Purpose** – Process a request through a chain of interceptors (e.g., logging,
authentication,audit) before reaching the controller.

**When to use** – When you need pre‑/post‑processing that can be added/removed
without touching the controller.

**Code snippet – WebMvcConfigurer adding interceptors**

```java
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new LoggingInterceptor())
                .addPathPatterns("/api/**");

        registry.addInterceptor(new AuthInterceptor())
                .addPathPatterns("/admin/**");
    }
}
```

--- 

## 🔟 Summary Cheat‑Sheet

| Pattern | Core Annotation / Class | Typical Use |
|---------|------------------------|-------------|
| MVC | `@RestController`, `@Controller` | Web endpoints / HTML views |
| Repository | `JpaRepository`, `CrudRepository` | Data access abstraction |
| Service Layer | `@Service`, `@Transactional` | Business logic orchestration |
| AOP | `@Aspect`, `@Around` | Logging, retries, security |
| Builder | `@Builder` (Lombok) | Complex DTO / command creation |
| Specification | `Specification<T>` | Dynamic JPA queries |
| Circuit Breaker | `@CircuitBreaker` (Resilience4j) | Fault tolerance |
| Handler Interceptors | `WebMvcConfigurer.addInterceptors` | Pre/post request processing |

---

*Feel free to copy the snippets into a fresh Spring Boot project, adjust package
names, and run `mvn spring-boot:run` to see them in action. Each pattern can be
combined with others – for example, a `@Service` that uses a `Repository`,
decorated with `@Transactional`, and protected by a `CircuitBreaker`.*