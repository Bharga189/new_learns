# Spring Boot Interview Code Snippets

A curated collection of code snippets and brief explanations for common Spring Boot interview questions, organised by difficulty level.

---

## Beginner

### Q1 – What is Spring Boot and why is it used?
```java
// DemoApplication.java
package com.example.demo;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```
*Spring Boot strips away boilerplate, provides auto‑configuration and an embedded server so you can run a self‑contained JAR.*

### Q2 – `@SpringBootApplication` annotation
```java
@SpringBootApplication // composed of @Configuration, @EnableAutoConfiguration, @ComponentScan
```
*Enables component scanning, auto‑configuration and marks the class as a spring configuration.*

### Q3 – Running as executable JAR
```bash
# Maven
mvn spring-boot:run          # runs the app
mvn package                  # creates the JAR

# Gradle
./gradlew bootRun
./gradlew build
```
*The `spring-boot-maven-plugin` / `spring-boot`gradle plugin packages the app with an embedded server.*

### Q4 – Starter dependencies
```xml
<!-- pom.xml -->
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
</dependency>
```
*Pulls in Spring MVC, Tomcat, Jackson, etc. Follows the `spring-boot-starter-*` naming convention.*

### Q5 – External configuration
```java
@RestController
@RequestMapping("/hello")
class HelloController {
    @Value("${greeting:Hello}")
    String greeting;

    @GetMapping
    String hi() { return greeting; }
}
```
*Properties are resolved from `application.properties`/`application.yml`, system properties, or env vars.*

---

## Intermediate

### Q6 – Request life‑cycle (HTTP → controller)
1. Embedded server receives request.  
2. `DispatcherServlet` resolves handler mapping.  
3. `HandlerAdapter` invokes the controller method.  
4. `HandlerMethodReturnValueHandler` writes the response (Jackson JSON, view, etc.).  
5. Filters/Interceptors run before/after.

### Q7 – Customising auto‑configuration
```java
@Configuration
class MyAutoConfig {
    @Bean
    @ConditionalOnMissingBean(DataSource.class)
    DataSource dataSource() {
        // your custom DataSource
    }
}
```
*Add beans that override or supplement auto‑configured ones.*

### Q8 – `@Conditional` example
```java
@Configuration
class DbConfig {
    @Bean
    @ConditionalOnClass({org.h2.Driver.class})
    DataSource h2DataSource() {
        // H2 DataSource
    }
}
```
*Bean registered only when the given class is on the classpath.*

### Q9 – `@Async` & enabling it
```java
@Configuration
@EnableAsync
class AsyncConfig { }

@Service
class OrderService {
    @Async
    public CompletableFuture<String> processOrder(Order o) {
        // long running task
        return CompletableFuture.completedFuture("done");
    }
}
```
*Methods execute in a separate thread pool (configured via `TaskExecutor`).*

### Q10 – Profiles
```yaml
# application.yml
spring:
  profiles:
    active: dev
```
```java
@Profile("prod")
@Bean
DataSource prodDataSource() { /* production DS */ }
```
*Different bean definitions per environment; activate with `--spring.profiles.active=prod`.*

### Q11 – Global exception handling
```java
@RestControllerAdvice
class GlobalExHandler {
    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<String> handle(DataAccessException e) {
        return ResponseEntity.status(500).body("DB error");
    }
}
```
*Centralised `@ExceptionHandler` for the whole app.*

### Q12 – `ApplicationEvent` + `ApplicationListener`
```java
// Event
public class OrderCreatedEvent { private final String orderId; public OrderCreatedEvent(String id) { this.orderId = id; } }

@Component
class OrderPublisher {
    @Autowired ApplicationEventPublisher publisher;
    void fire(Order o) { publisher.publishEvent(new OrderCreatedEvent(o.getId())); }
}

// Listener
@Component
class OrderListener {
    @EventListener
    onApplicationEvent(OrderCreatedEvent e) {
        System.out.println("Order created: " + e.getOrderId());
    }
}
```
*Decoupled communication via Spring's event model.*

### Q13 – Testcontainers integration test
```java
@SpringBootTest
@Testcontainers
class MyIntegrationTest {
    @Container
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.0");

    @Autowired TestcontainersJdbcRepository repo;
    // …
}
```
*Spawns a real MySQL container for integration tests.*

### Q14 – Securing a REST API (Spring Security)
```java
@Configuration @EnableWebSecurity
class SecurityConfig {
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
            .httpBasic(Customizer.withDefaults());
        return http.build();
    }
}
```
*Simple form‑based auth; replace with JWT, OAuth2, etc.*

### Q15 – `spring.main.banner-mode`
```yaml
spring:
  main:
    banner-mode: off   # hide banner on startup
```
*Useful for CI pipelines where you don’t want the ASCII art.*

### Q16 – `CommandLineRunner` / `ApplicationRunner`
```java
@Component
class StartupTask implements CommandLineRunner {
    public void run(String... args) {
        // runs after context refresh
    }
}
```
*or `ApplicationRunner` receiving `ApplicationArguments`.*

### Q17 – Environment variables as properties
```yaml
spring:
  datasource:
    url: ${JDBC_DATABASE_URL:jdbc:h2:mem:test}
```
*Falls back to H2 if `JDBC_DATABASE_URL` is not set.*

### Q18 – `MessageSource` for i18n
```java
@Bean
public MessageSource messageSource() {
    ResourceBundleMessageSource ms = new ResourceBundleMessageSource();
    ms.setBasename("messages");
    ms.setDefaultEncoding("UTF-8");
    return ms;
}
```
```properties
# messages.properties
app.welcome=Welcome

# messages_fr.properties
app.welcome=Bienvenue
```
*Inject `MessageSource` and use `#{code}` or `messageSource.getMessage(...)`.*

### Q19 – Fat JAR (executable JAR)
*Maven plugin*: `<spring-boot-maven-plugin/>`  
*Gradle*: `plugins { id 'org.springframework.boot' version '2.7.x' }`  
*Result*: a JAR that contains all dependencies and an embedded server; run with `java -jar app.jar`.

### Q20 – Actuator monitoring
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```
```yaml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics
```
*Exposes `/actuator/health`, `/actuator/metrics`, `/actuator/prometheus`.*

### Q21 – `@Repository`, `@Service`, `@Component`
```java
@Repository
interface UserRepo extends JpaRepository<User, Long> { }

@Service
class UserService { /* business logic */ }

@Component
class GenericComponent { }
```
*Stereotypes that auto‑detect via component scan; `@Repository` adds persistence exception translation.*

### Q22 – Pagination & sorting with Spring Data JPA
```java
@Repository
interface UserRepo extends JpaRepository<User, Long> {
    Page<User> findByLastName(String lastname, Pageable p);
}
```
```java
Pageable p = PageRequest.of(0, 10, Sort.by("firstName"));
Page<User> page = userRepo.findByLastName("Smith", p);
```
*Generates `LIMIT/OFFSET` + `ORDER BY`.*

### Q23 – `@ConfigurationProperties` vs `@Value`
```java
@ConfigurationProperties(prefix = "app")
public class AppProps {
    private String name;
    private int port;
    // getters / setters
}
```
```yaml
app:
  name: MyApp
  port: 8080
```
*Inject with `@Autowired AppProps`; `@Value` is for individual values.*

### Q24 – YAML hierarchical structure & sibling references
```yaml
server:
  port: 8080
spring:
  datasource:
    url: ${DB_URL:jdbc:h2:mem:test}
```
*Use `${other.key:default}` to reference other properties.*

### Q25 – Hot‑swap with `spring-boot-devtools`
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-devtools</artifactId>
    <optional>true</optional>
</dependency>
```
*Automatic restart on classpath changes during development; disabled in packaged JARs.*

### Q26 – `spring.main.lazy-initialization`
```yaml
spring:
  main:
    lazy-initialization: true
```
*Beans are created on first use, reducing startup time.*

### Q27 – Slice test annotations
```java
@WebMvcTest(UserController.class) // only web layer
class UserControllerTest { /* … */ }

@DataJpaTest // JPA + in‑memory DB
class UserRepoTest { /* … */ }
```
*Load only the required part of the context for faster tests.*

### Q28 – Integration test with random port
```java
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
class IntegrationTest {
    @Autowired TestRestTemplate template;

    @Test void hello() {
        int port = template.getRootUri().getPort();
        String body = template.getForObject("/hello", String.class);
        assertThat(body).contains("Hello");
    }
}
```
*Uses `localServerPort` or `TestRestTemplate` to call the running server.*

### Q29 – Custom `HandlerExceptionResolver`
```java
@Configuration
class CustomExceptionResolver implements WebMvcConfigurer {
    @Override
    public void configureHandlerExceptionResolvers(List<HandlerExceptionResolver> resolvers) {
        resolvers.add((request, response, ex) -> {
            // custom mapping
        });
    }
}
```
*Use when you need fine‑grained exception handling beyond `@ControllerAdvice`.*

### Q30 – `ThreadLocalRandom` vs `Random`
```java
int rand = ThreadLocalRandom.current().nextInt(0, 10);
// thread‑safe, no synchronization
```
*Prefer `ThreadLocalRandom` in concurrent code; `java.util.Random` requires external synchronization.*

### Q31 – `FailureAnalyzer`
```java
public class MyFailureAnalyzer implements org.springframework.boot.diagnostics.FailureAnalyzer {
    @Override
    public AnalysisResult analyze(Throwable throwable, Type type) {
        if (throwable instanceof MyException) {
            return new AnalysisResult("Check XYZ", "See docs");
        }
        return AnalysisResult.failure("Unknown failure");
    }
}
```
*Register via `META-INF/spring.factories` under `org.springframework.boot.diagnostics.FailureAnalyzer`.*

### Q32 – `@Validated` with groups
```java
public interface OnCreate {}

@PostMapping
public User create(@Validated({OnCreate.class}) @RequestBody User u) {
    return service.save(u);
}
```
*Allows method‑level validation groups; `@Valid` is field‑only.*

### Q33 – `MessageCodesResolver`
*Auto‑configured with `MessageSource`; generates additional error codes from field constraints for more granular messages.*

### Q34 – `DataSource` via HikariCP
```yaml
spring:
  datasource:
    type: com.zaxxer.hikari.HikariDataSource
    hikari:
      maximum-pool-size: 10
      connection-timeout: 30000
```
*Configure HikariCP pool properties.*

### Q35 – `ApplicationStartup` (Spring Boot 3)
```java
@Bean
ApplicationStartup startup() {
    return ApplicationStartup.noop(); // placeholder
    // use fluent API for early hooks
}
```
*Runs code before the full context is initialized; replaces some `CommandLineRunner` use‑cases.*

### Q36 – `@Valid` vs `@Validated`
- `@Valid` → triggers JSR‑380 validation on the whole object.  
- `@Validated` → adds grouping & dynamic validation groups.

### Q37 – Exposing custom metrics to Prometheus
```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-registry-prometheus</artifactId>
</dependency>
```
```yaml
management:
  endpoints:
    web:
      exposure:
        include: prometheus
```
*Provides `/actuator/prometheus` endpoint.*

### Q38 – `spring-boot-starter-websocket`
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```
*Enables WebSocket endpoints (`@ServerEndpoint` or `WebSocketConfigurer`).*

### Q39 – `spring-boot:run` vs `start`/`stop`
```bash
# run (compile + start)
mvn spring-boot:run

# start/stop (managed process)
mvn spring-boot:start   # starts in background
mvn spring-boot:stop    # stops it
```
*Useful for scripts/CI pipelines.*

### Q40 – Graceful shutdown hook
```java
@Bean
public CommandLineRunner shutdownHook() {
    return args -> {
        // close DB pools, HTTP clients, etc.
    };
}
```
*Or register `Runtime.getRuntime().addShutdownHook(new Thread(() -> …))`.*

### Q41 – `@EnableJpaRepositories` + `@EntityScan`
```java
@Configuration
@EnableJpaRepositories("com.example.repo")
@EntityScan("com.example.entity")
class JpaConfig { }
```
*Explicitly set base packages when component scanning misses them.*

### Q42 – `JpaVendorAdapter` abstraction
```java
@Bean
public JpaVendorAdapter jpaVendorAdapter() {
    return new HibernateJpaVendorAdapter(); // or EclipseLink, DataNucleus
}
```
*Allows swapping JPA implementation.*

### Q43 – Spring Boot with GraphQL
```xml
<dependency>
    <groupId>com.graphql-java</groupId>
    <artifactId>graphql-spring-boot-starter</artifactId>
</dependency>
```
*Define a `GraphQLSchema` bean; queries/mutations are resolved via data fetchers.*

### Q44 – `RestTemplate` vs `WebClient`
```java
// RestTemplate (sync, deprecated in 6.x)
String body = restTemplate.getForObject(url, String.class);

// WebClient (non‑blocking, reactive)
WebClient client = WebClient.create();
String body = client.get().uri(url).retrieve().bodyToMono(String.class).block();
```
*Choose `WebClient` for WebFlux / reactive stacks.*

### Q45 – Validation constraints & custom messages
```java
@Size(min = 5, max = 20, message = "Length must be between {min} and {max}")
String username;
```
```yaml
spring:
  messages:
    framework-name: MyApp
```
*Use `MessageCodesResolver` for auto‑generated codes.*

### Q46 – `TaskExecutor` (thread pool)
```java
@Bean
public TaskExecutor taskExecutor() {
    ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
    executor.setCorePoolSize(5);
    executor.setMaxPoolSize(10);
    executor.setQueueCapacity(20);
    executor.setThreadNamePrefix("my-");
    executor.initialize();
    return executor;
}
```
*Inject as `Executor` or use `@Async` with it.*

### Q47 – `spring.main.banner.charset`
```yaml
spring:
  main:
    banner-charset: UTF-8
```
*Change encoding if banner appears garbled in some consoles.*

### Q48 – `MultipartConfigElement` for file uploads
```java
@Bean
public MultipartConfigElement multipartConfig() {
    MultipartConfigFactory factory = new MultipartConfigFactory();
    factory.setMaxFileSize("10MB");
    factory.setMaxRequestSize("20MB");
    return factory.createConfig();
}
```
*Configured in a `@Configuration` class; used by `DispatcherServlet`.*

### Q49 – Password hashing with `MessageDigest`
```java
@Bean
public BCryptPasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
}
```
*Spring Security provides `BCryptPasswordEncoder`; wraps a `MessageDigest` (SHA‑256) internally.*

### Q50 – `spring-boot-starter-data-mongodb`
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-data-mongodb</artifactId>
</dependency>
```
*Provides MongoDB repository support; `EmbeddedMongo` for tests.*

---

## Advanced

### Q51 – CQRS pattern (simple example)
```java
// Command handler
@CommandHandler
Order handle(CreateOrderCmd cmd) {
    Order order = new Order();
    orderRepository.save(order);
    eventPublisher.publish(new OrderCreatedEvent(order.getId()));
    return order;
}

// Query side (projection)
@Projection(name = "orderSummary", types = {Order.class})
interface OrderSummaryProjection {
    @Id String id;
    String status;
    // other read‑model fields
}
```
*Command side writes; query side materialises a read model.*

### Q52 – Reactive programming with WebFlux
```java
@GetMapping("/users")
public Flux<User> getAllUsers() {
    return userService.findAll(); // returns Mono<User> or Flux<User>
}
```
*Requires `spring-boot-starter-webflux`; uses Project Reactor (`Mono`, `Flux`).*

### Q53 – Resilience4j integration
```xml
<dependency>
    <groupId>io.github.resilience4j</groupId>
    <artifactId>resilience4j-spring-boot2</artifactId>
</dependency>
```
```java
@CircuitBreaker(name = "orderCB", fallbackMethod = "fallback")
public Order placeOrder(Order o) { /* … */ }

public Order fallback(Order o, Throwable t) {
    return Order.builder().status("CIRCUIT_OPEN").build();
}
```
*Provides circuit breaker, retry, bulkhead, rate limiter.*

### Q54 – Spring Cloud Circuit Breaker abstraction
```yaml
spring:
  cloud:
    circuitbreaker:
      type: resilience4j # or hystrix, openshift
```
*Allows swapping the implementation without code changes.*

### Q55 – Distributed tracing (Jaeger/Zipkin)
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-zipkin</artifactId>
</dependency>
```
```yaml
spring:
  zipkin:
    base-url: http://zipkin:9411
  sleuth:
    enabled: true
```
*Propagates trace/span IDs via HTTP headers.*

### Q56 – Cache Abstraction
```java
@Configuration
@EnableCaching
class CacheConfig { }

@Service
class UserService {
    @Cacheable("users")
    public User getUser(String id) { /* … */ }
}
```
*Use EhCache, Hazelcast, Redis as the provider.*

### Q57 – Custom `WebFlux` filter
```java
@Component
public class JwtFilter implements WebFilter {
    @Override
    public Mono<ServerWebExchange> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return Mono.fromCallable(() -> {
            // JWT validation logic
            return chain.filter(exchange);
        });
    }
}
```
*Register as a `@Bean` of type `WebFilter`.*

### Q58 – Fat JAR vs Thin WAR
- **Fat JAR**: embedded server, self‑contained, easy Docker deployment.  
- **Thin WAR**: deploy to external servlet container (Tomcat, WildFly).  
*Choose based on ops model.*

### Q59 – `spring-boot-devtools` limitations
- Works best inside an IDE.  
- May not detect resource changes (`application.yml`) without restart flag.  
- Disabled in packaged JARs.

### Q60 – Distributed locking with Redis
```java
RedissonClient redisson = Redisson.create();
RLock lock = redisson.getLock("order:lock");
lock.lock();
try { /* critical section */ } finally { lock.unlock(); }
```
*Or use `SET IF NOT EXISTS` (SETNX) with `StringRedisTemplate`.*

### Q61 – `@Scheduled` triggers
```java
@Configuration
@EnableScheduling
class SchedConfig { }

@Component
class ScheduledTasks {
    @Scheduled(fixedRate = 5000)      // run every 5s (may overlap)
    void fixedRateTask() { /* … */ }

    @Scheduled(fixedDelay = 5000)    // wait for completion before next
    void fixedDelayTask() { /* … */ }

    @Scheduled(cron = "0 0 8 * * *") // at 08:00 daily
    void cronTask() { /* … */ }
}
```
*Use `fixedDelay` for safe periodic execution.*

### Q62 – Springdoc‑openapi (Swagger UI)
```xml
<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
    <version>2.1.0</version>
</dependency>
```
*Auto‑generates Swagger UI at `/swagger-ui.html`. Customize via an `OpenAPI` bean.*

### Q63 – Service mesh integration (Istio/Linkerd)
*Spring Boot services run alongside sidecar proxies; mTLS is automatic; no code change required beyond Kubernetes annotations.*

### Q64 – Fat JAR “double‑fat‑jar” problem
*When shading plugins re‑package Spring classes, you may get duplicate classes.*  
*Solution: use `spring-boot-maven-plugin` without custom shading, or exclude duplicates via `<exclude>`.*

### Q65 – Circuit breaker + retry (Resilience4j)
```java
@CircuitBreaker(name="orderCB", fallbackMethod="myFallback")
@Retry(name="orderRetry", fallbackMethod="myFallback")
public Order placeOrder(Order o) { /* … */ }

public Order myFallback(Order o, Throwable t) {
    return Order.builder().status("UNVAILABLE").build();
}
```
*Combines circuit breaking and retry logic.*

### Q66 – Akka actor model integration
```java
ActorSystem system = ActorSystem.create("spring-akka");
ActorRef myActor = system.actorOf(Props.create(MyActor.class), "myactor");
// send messages via ! or tell()
```
*Use for highly concurrent, distributed processing.*

### Q67 – GraalVM native image
```bash
# Maven
mvn spring-boot:native-image

# or Gradle
./gradlew nativeCompile
```
*Produces a native executable with low startup time; configure `native-image` plugin resources.*

### Q68 – JMX beans exposure
```yaml
spring:
  jmx:
    enabled: true
```
```java
@ManagedResource(objectName = ":type=Hello")
public class Hello {
    @ManagedOperation
    public String sayHello() { return "Hello JMX"; }
}
```
*Exposes via JConsole, VisualVM, or Prometheus JMX exporter.*

### Q69 – Spring Cloud Config Server
```yaml
server:
  port: 8888
spring:
  cloud:
    config:
      server:
        git:
          uri: https://github.com/org/config-repo
```
*Clients fetch `/{application}-{profile}.yml`; secure with basic auth or OAuth2.*

### Q70 – Global request ID filter (MDC correlation)
```java
@Component
public class RequestIdFilter implements Filter {
    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        String id = req.getHeader("X-Request-Id");
        if (id == null) id = UUID.randomUUID().toString();
        MDC.put("requestId", id);
        try {
            chain.doFilter(request, response);
        } finally {
            MDC.remove("requestId");
        }
    }
}
```
*Adds `X-Request-Id` header and logs with `MDC.get("requestId")`.*

### Q71 – `TaskExecutor` vs `CompletableFuture`
- **`TaskExecutor`** – Spring abstraction; manages thread pools.  
- **`CompletableFuture`** – JDK reactive future; used for non‑blocking chains.  
*Prefer `TaskExecutor` when you need pool control; `CompletableFuture` for async pipelines.*

### Q72 – Testcontainers + Kubernetes
```java
@SpringBootTest
@Testcontainers
class K8sTest {
    @Container
    static GenericContainer<?> redis = new GenericContainer<>("redis:6")
        .withExposedPorts(6379);

    // CI can translate this container image to a Helm chart/K8s deployment
}
```
*Spin up equivalent containers in CI pipelines via Helm/K8s jobs.*

### Q73 – `spring.security.filter-order`
```yaml
spring:
  security:
    filter-order: 0   # or a custom integer
```
*Insert a filter before `UsernamePasswordAuthenticationFilter`.*

### Q74 – `@ConfigurationProperties` validation
```java
@ConfigurationProperties(prefix = "app")
@Validated
public class AppConfig {
    @NotNull @Size(min = 3) String name;
}
```
*Spring Boot fails fast if required props are missing/malformed.*

### Q75 – Circuit breaker fallback to static response
```java
@CircuitBreaker(name = "orderCB", fallbackMethod = "fallback")
public Order placeOrder(Order o) { /* … */ }

public Order fallback(Order o, Throwable throwable) {
    return Order.builder().status("SERVICE_UNAVAILABLE").build();
}
```
*Returns a static response when downstream is down.*

### Q76 – Spring Cloud Sleeve vs Sleuth
- **Sleuth** (deprecated): Brave, B3 propagation.  
- **Sleeve** (now part of Spring Cloud OpenTelemetry): W3C Trace Context, automatic instrumentation for HTTP, DB, messaging.

### Q77 – Flyway schema evolution
```xml
<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-core</artifactId>
</dependency>
```
```properties
spring.flyway.locations=classpath:db/migration
```
*Versioned migrations (`V1__init.sql`, `V2__add_column.sql`) run on startup.*

### Q78 – `@PersistenceContext` vs `@Autowired` on `EntityManager`
```java
@PersistenceContext(unitName = "myPU")
EntityManager em; // JPA‑specific

@Autowired
EntityManager em; // works if bean is registered
```
*Use `@PersistenceContext` for clarity and persistence‑unit awareness.*

### Q79 – `spring.data.jpa.hibernate.ddl-auto`
```yaml
spring:
  jpa:
    hibernate:
      ddl-auto: update   # validate | update | create-drop | none
```
*`create-drop` drops tables on shutdown; use only in tests.*

### Q80 – `@Transactional` best practice
```java
@Service
class OrderService {
    @Transactional(readOnly = true) // for reads
    public Order getOrder(Long id) { /* … */ }

    @Transactional // for writes, rollback on exception
    public Order placeOrder(Order o) { /* … */ }
}
```
*Put annotations on service methods, not controllers.*

### Q81 – Spring Security OAuth2 Resource Server
```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-oauth2-resource-server</artifactId>
</dependency>
```
```yaml
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com
```
*Validates JWT signature, expiry, scopes automatically.*

### Q82 – `ApplicationRunListener` / `SpringApplicationRunListeners`
```java
public class StartupTimingListener implements ApplicationRunListener {
    @Override
    public void starting(StartingEvent startingEvent, ConfigurationConfiguration configurationConfiguration) {
        // record start time
    }
    // other lifecycle callbacks
}
```
*Hook into startup events for health checks, metrics, etc.*

### Q83 – `@IntegrationTest` (JUnit 5 extension)
```java
@SpringBootTest
@IntegrationTest // starts server on random port
class IntegrationTestClass { /* … */ }
```
*Convenient way to launch the server for integration tests.*

### Q84 – Circuit breaker enable/disable flag
```yaml
spring:
  cloud:
    circuitbreaker:
      enabled: true   # toggle auto‑configuration
```

### Q85 – Content negotiation via parameter
```yaml
spring:
  mvc:
    contentnegotiation:
      favor-parameter: true
      parameter-name: format
```
*Use `GET /api/users?format=json` to request a representation.*

### Q86 – `fixedDelay` vs `fixedRate` pitfalls
- `fixedRate`: may execute concurrently if previous hasn't finished.  
- `fixedDelay`: waits for the task to complete before scheduling the next run.  
*Prefer `fixedDelay` for safe periodic tasks.*

### Q87 – Global exception handler with MDC request ID
```java
@RestControllerAdvice
class GlobalExHandler {
    @ExceptionHandler(Exception.class)
    ResponseEntity<String> handle(Exception e, HttpServletRequest request) {
        String requestId = MDC.get("requestId");
        log.error("Exception for request {}: {}", requestId, e.getMessage());
        return ResponseEntity.status(500).body("error");
    }
}
```
*Ensures correlation data appears in logs.*

### Q88 – `@ModelAttribute` binding & nested objects
```java
@PostMapping("/user")
public String process(@ModelAttribute UserDTO dto, BindingResult result) {
    if (result.hasErrors()) return "form";
    // dto contains nested Address, Phone, etc.
}
```
*Auto‑populates command objects from request parameters; supports `@Valid`.*

### Q89 – `spring.profiles.include` vs `import`
```yaml
# profile-a.yml
spring:
  profiles:
    include: profile-b   # adds beans from profile-b

# profile-b.yml (imported)
spring:
  profiles:
    import: profile-c   # imports beans from profile-c
```
*`include` adds conditionally; `import` brings in an entire configuration file.*

### Q90 – `@Lazy` on beans
```java
@Bean
@Lazy
public ExpensiveService expensiveService() {
    return new ExpensiveService();
}
```
*Creates a proxy; the bean is instantiated on first use, useful for heavy or circular‑dependency scenarios.*

### Q91 – Custom `WebMvcConfigurer`
```java
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addFormatters(FormatterRegistry registry) {
        registry.addFormatter(new LocalDateFormatter("yyyy-MM-dd"));
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addHandler(new LoggingInterceptor());
    }
}
```
*Override specific MVC behaviours without extending a base class.*

### Q92 – Spring Cloud Contract (pact‑style contracts)
```groovy
// src/main/resources/contracts/CreateOrder.groovy
when:
    request.path('/orders') method: post body:
        '''
        {
            "item":"widget",
            "qty":1
        }
'''
will:
    status 201
    body:
        '''
        {
            "orderId":"123"
        }
'''
```
*Generates stubs and tests for consumer‑driven contracts.*

### Q93 – `ApplicationEventPublisher` broadcasting
```java
@Autowired ApplicationEventPublisher publisher;

void fireDomainEvent() {
    publisher.publishEvent(new DomainEvent("some data"));
}
```
*Listeners annotated with `@EventListener` receive the event.*

### Q94 – `JndiTemplate` usage
```java
@Autowired JndiTemplate jndiTemplate;
DataSource ds = (DataSource) jndiTemplate.lookup("java:comp/env/jdbc/myds");
```
*Useful inside application servers (WebLogic, WebSphere) for JNDI lookups.*

### Q95 – `@SecondaryIndex` (NoSQL)
```java
@SecondaryIndex(name = "email_idx", type = IndexType.STRING)
private String email;
```
*Creates a secondary index declaratively for Couchbase/MongoDB.*

### Q96 – `spring.session.data.redis` for distributed sessions
```yaml
spring:
  session:
    type: redis
    redis:
      server-url: redis://localhost:6379
```
*Stores HTTP sessions in Redis; works across multiple instances.*

### Q97 – `@ConfigurationPropertiesScan`
```java
@ConfigurationPropertiesScan("com.example.props")
class AppConfig { }
```
*Automatically discovers `@ConfigurationProperties` classes; equivalent to `@EnableConfigurationProperties`.*

### Q98 – `Bulkhead` with WebFlux
```java
Mono<Order> bulkheaded = Bulkhead.decorate(
    Mono.just(order),
    Bulkhead.ofDefaults("orderBulkhead")
);
```
*Limits concurrent executions; combined with `@CircuitBreaker`.*

### Q99 – Custom property sources at runtime
```java
ConfigurableEnvironment env = ((ConfigurableApplicationContext) context).getEnvironment();
env.getPropertySources().addFirst(new MapPropertySource("featureFlags",
    Map.of("new.checkout", "true")));
```
*Inject feature flags or overrides without restart.*

### Q100 – “Self‑healing” service restart
*Use process managers:*
- **systemd**: `Restart=always`
- **Docker**: `--restart=always`
- **Kubernetes**: `restartPolicy: Always`
*Combine with `/actuator/health` liveness/readiness probes.*

---

**How to use this file**

1. Save it as `spring-boot-interview-snippets.md` in your repo.  
2. Open the file in any Markdown viewer or editor.  
3. Each snippet is self‑contained; you can copy‑paste the Java code into a fresh Spring Boot project (start.spring.io) and run it.  
4. Experiment by changing properties, conditions, or annotations and observe the effect – great practice for interview scenarios.

*Happy interviewing!*