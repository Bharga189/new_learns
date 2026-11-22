# Spring Boot – Other Important Features (Questions & Answers)

This file gathers a variety of essential Spring Boot features that complement the core
patterns and transaction/distributed‑locking topics. Each entry contains a question,
a concise answer, and a ready‑to‑run code snippet.

--- 

## Q1: How to enable and configure Spring Cache abstraction?

**Answer**

Spring provides a declarative caching layer through `@Cacheable`, `@CachePut`,
`@CacheEvict`. The actual caching implementation (Guava, Caffeine, Redis, etc.) is
plugged in via a `CacheManager` bean.

**Steps**

1. Add a starter:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-cache</artifactId>
</dependency>
```

2. Annotate your configuration:

```java
@Configuration
@EnableCaching
public class CacheConfig {
}
```

3. Define a `CacheManager` bean (Caffeine example):

```java
@Bean
public CacheManager caffeineCacheManager() {
    Caffeine<Object, Object> caffeine = Caffeine.newBuilder()
            .maximumSize(100)
            .expireAfterWrite(Duration.ofMinutes(5));
    return CaffeineCacheManager.from(caffeine);
}
```

4. Use the annotations:

```java
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository repo;

    @Cacheable("productDetails")               // key = method args automatically
    public ProductDto getById(Long id) {
        return ProductDto.fromEntity(repo.findById(id).orElseThrow());
    }

    @CachePut(value = "productDetails", key = "#product.id") // updates cache on mutation
    public ProductDto update(ProductDto product) {
        return ProductDto.fromEntity(repo.save(ProductEntity.fromDto(product)));
    }

    @CacheEvict(value = "productDetails", key = "#id")
    public void delete(Long id) {
        repo.deleteById(id);
    }
}
```

**Result** – Subsequent calls to `getById` hit the Caffeine cache; updates/invalidate the cache automatically.

--- 

## Q2: How to schedule tasks with `@Scheduled`?

**Answer**

Spring Boot’s `spring.task.scheduling` properties let you run method‑level or
cron‑style tasks without writing a separate scheduler main class.

**Enable scheduling**

```java
@Configuration
@EnableScheduling
public class SchedConfig {
}
```

or set in `application.yml`:

```yaml
spring:
  task:
    scheduling:
      pool:
        size: 8
```

**Annotations**

| Annotation | Meaning |
|------------|----------|
| `@Scheduled(fixedDelay = 5000)` | Run after the previous execution finishes, 5 s gap. |
| `@Scheduled(fixedRate = 5000)` | Try to run every 5 s from the *start* of the previous run. |
| `@Scheduled(cron = "0 0 6 * * *")` | Run at 06:00 every day. |

**Code snippet – daily batch**

```java
@Component
@RequiredArgsConstructor
public class BatchScheduler {

    private final OrderRepository orderRepo;
    private final EmailService emailService;

    @Scheduled(cron = "0 0 3 * * *") // 03:00 AM daily
    public void generateDailyReport() {
        List<OrderDto> report = orderRepo.findAllCompletedYesterday()
                .stream()
                .map(OrderDto::fromEntity)
                .collect(toList());

        String content = "Daily order summary: " + report.size() + " orders.";
        emailService.send("ops@example.com", "Daily Report", content);
    }
}
```

**Pool configuration**

```yaml
spring:
  task:
    execution:
      pool:
        core-size: 2
        max-size: 5
        queue-capacity: 100
```

--- 

## Q3: What Actuator endpoints are most useful in production?

**Answer**

Spring Boot Actuator exposes a set of HTTP endpoints under `/actuator`. The most
commonly monitored are:

| Endpoint | Purpose |
|----------|---------|
| `health` | Basic application health (UP/DOWN), custom health contributors. |
| `metrics` | Exposes metrics (JVM, HTTP request latency, counters) to Prometheus/Grafana. |
| `info` | Arbitrary application info (version, build time) from `application.properties`. |
| `loggers` | Change logging levels at runtime (`POST /actuator/loggers`). |
| `shutdown` *(disabled by default)* | Graceful shutdown via HTTP POST. |
| `beans` | List all Spring beans and their scopes (debugging). |
| `httptrace` | Recent HTTP request/response trace (useful for debugging clients). |

**Enable Actuator**

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-actuator</artifactId>
</dependency>
```

**Minimal `application.yml`**

```yaml
management:
  endpoints:
    web:
      exposure: health,info,metrics
  endpoint:
    health:
      show: always
      probes:
        enabled: true
```

**Custom health contribution**

```java
@Component
public class DatabaseHealthContributor implements HealthContributor {

    private final DataSource dataSource;

    @Override
    public HealthContribute health() {
        try (Connection c = dataSource.getConnection()) {
            return Health.builder()
                    .up()
                    .withDetail("db", "OK")
                    .build();
        } catch (SQLException e) {
            return Health.down(e);
        }
    }
}
```

--- 

## Q4: How to integrate Spring Security with a minimal JWT‑based API?

**Answer**

1. Add starter:

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>
```

2. Configure a `SecurityFilterChain` that validates a Bearer token:

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())               // REST APIs usually disable CSRF
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/public/**").permitAll()
                .requestMatchers("/api/actuator/**").permitAll()
                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth2 -> oauth2
                .jwt(JwtSettings.with().jwtAuthenticationConverter(jwt -> { /* custom claims */ return null; }))
            );
        return http.build();
    }
}
```

3. Add a `WebSecurityConfigurerAdapter`‑less bean (Spring Boot 3.x uses the above
pattern). For token validation you can use `jjwt` or `nimbus-jose-jwt`:

```xml
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt</artifactId>
    <version>0.9.1</version>
</dependency>
```

**Utility to extract user identity**

```java
@Component
public class JwtUtil {

    private final String secret = "your-256-bit-secret";

    public String extractUsername(String token) {
        return Jwts.parserBuilder()
                .setSigningKey(secret.getBytes())
                .build()
                .parseClaimsJws(token)
                .getBody()
                .getSubject();
    }

    public boolean validateToken(String token) {
        try {
            Jwts.parserBuilder().setSigningKey(secret.getBytes()).build().parse(token);
            return true;
        } catch (JException e) {
            return false;
        }
    }
}
```

**Controller example**

```java
@RestController
@RequestMapping("/api")
public class ApiController {

    private final JwtUtil jwtUtil;

    public ApiController(JwtUtil jwtUtil) { this.jwtUtil = jwtUtil; }

    @GetMapping("/hello")
    public String hello(@RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        if (!jwtUtil.validateToken(token)) throw new RuntimeException("Invalid token");
        String user = jwtUtil.extractUsername(token);
        return "Hello, " + user + "!";
    }
}
```

--- 

## Q5: How to use Spring’s WebClient for reactive HTTP calls?

**Answer**

Spring WebFlux provides `WebClient`, a non‑blocking HTTP client that returns
`Mono`/`Flux` streams. It can be used in any Spring Boot app (even without full
WebFlux) by adding the `spring-boot-starter-webflux` starter.

**Add dependency**

```xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-webflux</artifactId>
</dependency>
```

**Basic GET (Mono)**

```java
@Service
@RequiredArgsConstructor
public class GithubClient {

    private final WebClient webClient = WebClient.create("https://api.github.com");

    public Mono<Repository> getRepo(String owner, String repoName) {
        return webClient.get()
                .uri("/repos/{owner}/{repo}", owner, repoName)
                .retrieve()
                .bodyToMono(Repository.class);
    }
}
```

**POST with body (Mono<Void>)**

```java
public Mono<Void> createIssue(String owner, String repo, String title, String body) {
    IssueDto dto = new IssueDto(title, body);
    return webClient.post()
            .uri("/repos/{owner}/{repo}/issues", owner, repo)
            .contentType(MediaType.APPLICATION_JSON)
            .bodyValue(dto)
            .retrieve()
            .bodyToMono(Void.class);
}
```

**Reactive pipeline example**

```java
public void printPopularRepos() {
    webClient.get()
            .uri("https://api.github.com/search/repositories?q=language:java+stars:>10000")
            .retrieve()
            .bodyToMono(SearchResults.class)
            .subscribe(repos -> repos.getItems().stream()
                    .limit(5)
                    .forEach(r -> System.out.println("- " + r.getFullName() + " (" + r.getStargazerCount() + "★)")));
}
```

--- 

## Q6: How to externalize configuration with profile‑specific `application.yml`?

**Answer**

Spring Boot supports multiple profile files:

* `application.yml` (default)
* `application-dev.yml`
* `application-prod.yml`
* `application-test.yml`

Activate a profile via `spring.profiles.active` property or JVM arg.

**Example – different datasource per profile**

```yaml
# application.yml
spring:
  profiles:
    active: @activatedProperties${SPRING_PROFILES:dev}
```

```yaml
# application-dev.yml
spring:
  datasource:
    url: jdbc:h2:mem:devdb
    driver-class-name: org.h2.Driver
    username: sa
    password: ""
  jpa:
    hibernate:
      ddl-auto: create-drop
```

```yaml
# application-prod.yml
spring:
  datasource:
    url: jdbc:postgresql://prod-db:5432/mydb
    username: produser
    password: ${PROD_DB_PASSWORD:secret}
  jpa:
    hibernate:
      ddl-auto: validate
```

**Use `@Profile` on beans**

```java
@Configuration
public class JpaConfig {

    @Bean
    @Profile("prod")
    public LocalContainerEntityManagerFactoryBean entityManagerFactoryProd(
            EntityManagerFactoryBuilder builder,
            @Qualifier("prodDataSource") DataSource ds) {
        return createEmf(builder, ds, "prod");
    }

    @Bean
    @Profile("dev")
    public LocalContainerEntityManagerFactoryBean entityManagerFactoryDev(
            EntityManagerFactoryBuilder builder,
            @Qualifier("devDataSource") DataSource ds) {
        return createEmf(builder, ds, "dev");
    }
    // … shared helper method …
}
```

--- 

## Q7: How to measure and report custom application metrics?

**Answer**

1. Add Micrometer dependency (already included with Actuator).

```xml
<dependency>
    <groupId>io.micrometer</groupId>
    <artifactId>micrometer-prometheus</artifactId>
</dependency>
```

2. Register counters, gauges, or timers:

```java
@Service
@RequiredArgsConstructor
public class OrderMetrics {

    private final MeterRegistry registry;

    public void recordOrderProcessingTimeMs(long mills) {
        registry.timer("order.processing.time")
                .record(mills, TimeUnit.MILLISECONDS);
    }

    public void incrementOrderCount() {
        Counter counter = registry.counter("order.count");
        counter.increment();
    }
}
```

3. Instrument your service:

```java
@Transactional
public OrderDto placeOrder(PlaceCmd cmd) {
    long start = System.nanoTime();
    OrderDto dto = orderService.place(cmd);
    long mills = TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - start);
    metric.recordOrderProcessingTimeMs(mills);
    return dto;
}
```

4. Expose via Actuator:

```yaml
management:
  endpoints:
    web:
      exposure: health,info,metrics
```

Visit `http://localhost:8080/actuator/metrics/order.processing.time` to see the
timer data (average, max, etc.).

--- 

## Q8: How to externalize secrets without committing them to source control?

**Answer**

* **Spring Cloud Config** – central Git‑based repo holding `application.yml` per
  environment; secrets can be encrypted with `spring.cloud.config.server.git.uri`
  + `encrypt.key`.
* **Spring Environment with `@PropertySource`** – load from a `.properties` file
  that is git‑ignored; developers add a `local.properties` example.
* **Jasypt** – encrypt/decrypt properties automatically.

**Quick Jasypt example**

1. Add dependency:

```xml
<dependency>
    <groupId>com.github.ulisesbocchio</groupId>
    <artifactId>spring-boot-jasypt-spring-boot3-starter</artifactId>
    <version>2.0.0</version>
</dependency>
```

2. Encrypt a value via the Jasypt CLI:

```bash
mvn spring-boot:run -Dexec.mainClass="com.jasypt.cli.JasyptCli" -Dexec.args="encrypt -p mySecret -s myPassword"
# yields:ENC(abcd1234)
```

3. Use in `application.yml`:

```yaml
spring:
  datasource:
    url: jdbc:mysql://${MYSQL_URL:localhost:3306/mydb}
    username: ${MYSQL_USER:root}
    password: ${MYSQL_PASSWORD:ENC(abcd1234)}
```

Jasypt will automatically decrypt the `ENC(...)` value at runtime.

--- 

## Q9: How to implement graceful shutdown (e.g., via `CTRL+C` or HTTP POST)?

**Answer**

Spring Boot 3.x supports an `shutdown` endpoint (disabled by default). To enable:

```yaml
management:
  endpoints:
    web:
      exposure: shutdown
  endpoint:
    shutdown:
      enabled: true
```

**Programmatic shutdown**

```java
@RestController
@RequestMapping("/admin")
public class AdminController {

    @PostMapping("/shutdown")
    public String shutdown(@RequestParam(required false) Duration timeout) {
        if (timeout != null) {
            SpringApplication.exit(
                    SpringApplication.run(MyApp.class),
                    ExitCodeGenerator::getSystemExitCode);
        } else {
            System.exit(0);
        }
        return "Shutdown scheduled";
    }
}
```

**Graceful shutdown hook (custom)**

```java
@Configuration
public class ShutdownHookConfig {

    @Bean
    public CommandLineRunner registerShutdownHook() {
        return args -> {
            Runtime.getRuntime().addShutdownHook(new Thread(() -> {
                // e.g., close DB connections, flush caches
                System.out.println(" JVM shutting down – cleaning up resources");
            }));
        };
    }
}
```

When the process receives `SIGTERM` or `CTRL+C`, the hook runs before the JVM exits,
allowing you to close resources, finish in‑flight requests (if using a servlet container),
or persist state.

--- 

## 📘 Quick Reference Cheat‑Sheet

| Feature | Key Annotation / Property | Typical Use |
|---------|--------------------------|-------------|
| Caching | `@EnableCaching`, `@Cacheable`, `CacheManager` | Avoid duplicate DB calls |
| Scheduling | `@EnableScheduling`, `@Scheduled(fixedDelay/cron)` | Batch jobs, periodic tasks |
| Actuator | `spring-boot-starter-actuator`, `management.endpoints.web.exposure` | Health, metrics, info, logging control |
| Security (JWT) | `SecurityFilterChain`, `oauth2ResourceServer.jwt`, `WebSecurityConfigurerAdapter` (deprecated) | Auth‑protected REST APIs |
| Reactive HTTP | `WebClient`, `spring-boot-starter-webflux` | Non‑blocking client calls |
| Profiles | `spring.profiles.active`, `application-{profile}.yml` | Environment‑specific beans/Datasources |
| Metrics (Micrometer) | `MeterRegistry`, `Timer`, `Counter` | Custom metrics exposed via `/actuator/metrics` |
| Secrets | Jasypt, Spring Cloud Config, `application.yml` encrypted properties | Hide passwords, API keys |
| Shutdown | `management.endpoint.shutdown.enabled`, `SpringApplication.exit()`, `Runtime.addShutdownHook` | Graceful process termination |

--- 

*All snippets are copy‑and‑paste ready. Add the relevant starter dependencies,
adjust package names, and run `mvn spring-boot:run` (or the appropriate test) to
verify the behaviour. These features complement the core patterns, transaction
management, and distributed locking discussed in the other markdown files.*