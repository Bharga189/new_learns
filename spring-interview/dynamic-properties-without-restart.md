# Dynamic Property Changes Without Restarting Spring Boot

Spring Boot is traditionally restarted when configuration changes, but several mechanisms allow you to **update properties at runtime** and have the application pick them up immediately. Below are the most common, production‑ready approaches, with explanations and ready‑to‑copy code snippets.

---  

## 1️⃣ Why you might need runtime property changes

| Scenario | Typical use‑case |
|----------|------------------|
| Feature flags | Turn a feature on/off for a subset of users without a deploy. |
| Environment‑specific thresholds | Change cache TTL, rate limits, or time‑outs on the fly. |
| Multi‑tenant configuration | Each tenant gets its own DB URL, API key, etc., without separate instances. |
| A/B testing | Switch between two implementations while the service stays up. |

---  

## 2️⃣ Core concepts that enable hot‑swap

| Concept | What it does |
|---------|--------------|
| **`@RefreshScope`** | Makes `@ConfigurationProperties` beans (or any Spring bean) participate in the `/actuator/refresh` endpoint. When the endpoint is called, Spring recreates the bean with new property values. |
| **`Environment` abstraction** | `ConfigurableEnvironment` lets you add, remove, or modify property sources at runtime. Changes are immediately visible to beans that resolve `Environment` or use `@Value`. |
| **`MutablePropertySources`** | Directly manipulate the property source stack (add a new `MapPropertySource`, `SystemProperties`, etc.). |
| **Spring Cloud Config** | Centralised external configuration stored in Git; the client can call `/refresh` to reload changed files without a full JVM restart. |
| **`@SpringBootApplication.setAdditionalProfiles`** | Not a true hot‑swap, but can add/remove profiles at runtime if you recreate the context. |

The remainder of this guide focuses on the three most practical techniques:

1. **RefreshScope + Actuator** – best for `@ConfigurationProperties`.
2. **MutablePropertySources** – best for ad‑hoc, programmatic changes.
3. **Spring Cloud Config refresh** – best when you already have a central config repo.

---  

## 3️⃣ Technique 1 – `@RefreshScope` + Actuator

### 3.1 How it works

1. Mark your configuration POJO with `@ConfigurationProperties` **and** `@RefreshScope`.
2. When a property changes, call `POST /actuator/refresh` (or use the `EnvironmentChangeEvent` mechanism).
3. Spring destroys the old bean and creates a new instance with the updated properties.

### 3.2 Minimal example

#### 3.2.1 `application.yml`

```yaml
spring:
  application:
    name: dynamic-prop-demo
  profiles:
    active: dev

management:
  endpoints:
    web:
      exposure:
        include: refresh,health
```

#### 3.2.2 `AppProps.java` (configuration POJO)

```java
package com.example.dynamicprops;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.RefreshScope;

@Configuration
@ConfigurationProperties(prefix = "app")
@RefreshScope                     // <‑‑ makes it refresh‑able
public class AppProps {

    private String welcomeMessage = "Welcome default";
    private int maxItems = 10;

    // getters & setters (required by Spring Boot binding)
    public String getWelcomeMessage() { return welcomeMessage; }
    public void setWelcomeMessage(String welcomeMessage) {
        this.welcomeMessage = welcomeMessage;
    }

    public int getMaxItems() { return maxItems; }
    public void setMaxItems(int maxItems) { this.maxItems = maxItems; }
}
```

#### 3.2.3 `RefreshController.java` (demo endpoint that triggers a property change)

```java
package com.example.dynamicprops;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cloud.context.config.service.ConfigurationPropertySource;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/dynamic")
public class RefreshController {

    @Autowired
    private AppProps appProps;                // the @RefreshScope bean

    @Autowired
    private ConfigurableEnvironment env;     // to add a new property source if needed

    /**
     * Simple endpoint that updates the welcome message and immediately refreshes the bean.
     */
    @PostMapping("/update-message")
    public ResponseEntity<String> updateMessage(@RequestParam String newMessage) {
        // 1️⃣ Update the property source (this is optional – you could also just set the field)
        Map<String, Object> map = new HashMap<>();
        map.put("app.welcomeMessage", newMessage);
        MapPropertySource psp = new MapPropertySource("dynamic-app-prop", map);
        env.getPropertySources().addFirst(psp);   // highest precedence

        // 2️⃣ Trigger the refresh endpoint behaviour manually
        // Spring's RefreshScope will automatically re‑create the bean on next access,
        // but we can also POST /actuator/refresh to force it.
        // Here we simply return the current value to prove it changed.
        String current = appProps.getWelcomeMessage();
        return ResponseEntity.ok("Message updated to: " + current);
    }

    /**
     * Explicitly refresh all beans that carry @RefreshScope.
     * In a real app you would call: curl -X POST http://host:port/actuator/refresh
     */
    @PostMapping("/refresh-all")
    public ResponseEntity<String> refreshAll(@Autowired org.springframework.context.ApplicationContext ctx) {
        // RefreshScope uses the Spring Cloud context refresh mechanism.
        // The simplest way is to invoke the actuator endpoint, but we can also
        // refresh manually for demonstration:
        ctx.getBeanFactory().destroyBean("appProps"); // destroy old bean
        // Spring will create a new one on next injection.
        return ResponseEntity.ok("Refresh triggered – new value will be picked up on next request.");
    }
}
```

**How to test**

```bash
# 1️⃣ Start the app (mvn spring-boot:run)
# 2️⃣ Call the update endpoint
curl -X POST http://localhost:8080/dynamic/update-message?newMessage=Hello%20Dynamic! \
     -H "Content-Type: application/json"

# 3️⃣ Verify via another endpoint or logging that the new message is now in effect.
# 4️⃣ Optionally, hit the actuator refresh endpoint:
curl -X POST http://localhost:8080/actuator/refresh
```

### 3.3 When to use this approach

* You already have **`spring-boot-starter-actuator`** in the project.
* Your configuration lives in `@ConfigurationProperties` POJOs.
* You want a **single‑click** UI or API call to toggle settings.

---  

## 4️⃣ Technique 2 – Directly manipulating `MutablePropertySources`

### 4.1 How it works

* `ConfigurableEnvironment` exposes `getPropertySources()`, which returns a `MutablePropertySources` object.
* You can **add** a new `MapPropertySource` (or any `PropertySource`) at the front of the list, **override** an existing property, or **remove** one.
* Beans that resolve `${...}` via `Environment` or `@Value` will see the change **immediately**, without needing a refresh endpoint.

### 4.2 Code snippet

```java
package com.example.directprops;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.config.ConfigFileApplicationListener;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.context.annotation.*;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.HashMap;
import java.util.Map;

@Configuration
@ConfigurationPropertiesScan("com.example.directprops")   // picks up @ConfigurationProperties classes
public class DynamicPropsConfig {

    // Example of a @Value that will pick up a runtime‑added property source
    @Value("${dynamic.greeting:Hello static}")
    private String greeting;

    public String getGreeting() { return greeting; }
    public void setGreeting(String greeting) { this.greeting = greeting; }
}

@Service
@RequiredArgsConstructor
class GreetingService {

    private final DynamicPropsConfig config;

    void printGreeting() {
        System.out.println("Current greeting: " + config.getGreeting());
    }
}

@Component
class RuntimePropertyUpdater {

    private final ConfigurableEnvironment environment;

    RuntimePropertyUpdater(ConfigurableEnvironment environment) {
        this.environment = environment;
    }

    /**
     * Update a dynamic property at runtime.
     * The change is effective immediately for all beans that resolve through the Environment.
     */
    void setDynamicGreeting(String newGreeting) {
        Map<String, Object> map = new HashMap<>();
        map.put("dynamic.greeting", newGreeting);
        MapPropertySource psp = new MapPropertySource("dynamic-greeting-src", map);
        // Insert at the front so it outranks other sources
        environment.getPropertySources().addFirst(psp);
        System.out.println("Property 'dynamic.greeting' set to: " + newGreeting);
    }
}
```

**Using the service**

```java
@RestController
@RequestMapping("/runtime")
class RuntimeController {

    private final RuntimePropertyUpdater updater;
    private final GreetingService svc;

    RuntimeController(RuntimePropertyUpdater updater, GreetingService svc) {
        this.updater = updater;
        this.svc = svc;
    }

    @PostMapping("/greeting")
    String setGreeting(@RequestParam String message) {
        updater.setDynamicGreeting(message);
        svc.printGreeting();   // will print the new value immediately
        return "Greeting updated to: " + message;
    }
}
```

**Test**

```bash
# start the app
# then
curl -X POST http://localhost:8080/runtime/greeting?message=Hello%20Runtime!
# console output will show “Current greeting: Hello Runtime!”
```

### 4.3 Pros & cons

| Pros | Cons |
|------|------|
| No need for `@RefreshScope` or actuator. | Changes are **not** persisted across restarts (they live only in the running JVM). |
| Works for any `@Value` or `Environment` lookup. | Requires you to manage the property‑source stack yourself (order matters). |
| Good for quick experiments, feature flags, or multi‑tenant overrides. | Not ideal for complex hierarchical YAML/JSON configs; you’d have to re‑create the whole YAML structure in a `MapPropertySource`. |

---  

## 5️⃣ Technique 3 – Spring Cloud Config + `/refresh`

### 5.1 Overview

*Spring Cloud Config* provides a central Git‑backed (or SVN) repository of configuration files. Spring Boot clients can pull properties from that repo at startup, and, when the files change, they can **refresh** the affected beans without a full JVM restart.

### 5.2 Minimal client setup

#### 5.2.1 `application.yml` (client)

```yaml
spring:
  application:
    name: config-client
  cloud:
    config:
      uri: http://localhost:8888   # URL of the Config Server
      # optional: default profile = dev
      # optional: label = master

management:
  endpoints:
    web:
      exposure:
        include: refresh,health
```

Create a file in the config repo, e.g., `dynamic-props.yml`:

```yaml
dynamic:
  greeting: "Hello from Config Server"
```

#### 5.2.2 `bootstrap.yml` (must be present on the classpath)

```yaml
spring:
  cloud:
    config:
      enabled: true
```

#### 5.2.3 `DemoApplication.java`

```java
@SpringBootApplication
public class DemoApplication {
    public static void main(String[] args) {
        SpringApplication.run(DemoApplication.class, args);
    }
}
```

No extra code is required – the client automatically binds properties from the remote file.

### 5.3 Refreshing at runtime

**Using the actuator endpoint** (same as Technique 1, because `@RefreshScope` works regardless of where the properties originated):

```bash
curl -X POST http://localhost:8080/actuator/refresh
```

**Result** – any bean annotated with `@RefreshScope` and prefixed with `dynamic.*` will be recreated with the new values from the config file.

### 5.4 Adding/updating a property without editing the file

You can also **programmatically** add a property source that overrides the config file value (similar to Technique 2), but the typical flow is:

1. Edit `dynamic-props.yml` in the Git repo.
2. Commit & push.
3. Call `/actuator/refresh`.

Because the config server watches the repo (default polling interval 30 seconds, configurable), the client may also receive an `EnvironmentChangeEvent` automatically if you have `spring.cloud.config.fail-fast=true` and `spring.cloud.config.username/password` set, etc. However, the explicit `/refresh` call is the most reliable.

### 5.5 When to choose Spring Cloud Config

* You already have a **Git‑based config repo** (or want one).
* Multiple microservices share the same configuration and you want a single source of truth.
* You’re comfortable operating a small Config Server (it’s just another Spring Boot app).
* You need **auditability** – every change is a commit in Git.

---  

## 6️⃣ Choosing the right technique – quick decision matrix

| Requirement | Recommended technique |
|-------------|-----------------------|
| Simple, self‑contained app; need to toggle a flag via API | **Technique 1 – `@RefreshScope` + Actuator** |
| Need to change many ad‑hoc properties at runtime, no extra service | **Technique 2 – `MutablePropertySources`** |
| Centralised config for many services, already using (or willing to use) Git | **Technique 3 – Spring Cloud Config + `/refresh`** |
| Must persist the change across JVM restarts | Persist the new value in your config repo (Techniques 1 or 3) or a database, not in‑memory only. |
| Avoid adding dependencies (Actuator, Cloud) | Use **Technique 2** only, keeping the property‑source manipulation minimal. |

---  

## 7️⃣ Full‑project structure (Maven) – copy‑paste ready

```
src/
 └─ main/
     └─ java/
         └─ com/
             └─ example/
                 └─ dynamicprops/
                     ├─ DynamicApplication.java
                     ├─ AppProps.java                (@RefreshScope)
                     ├─ RefreshController.java       (actuator demo)
                     ├─ DynamicPropsConfig.java     (@Value + MutablePropertySources)
                     └─ RuntimePropertyUpdater.java (direct env update)
     └─ resources/
         ├─ application.yml
         └─ bootstrap.yml   (only needed for Cloud Config client)
```

**`application.yml`** (covers both techniques – you can comment out the Cloud part if you only use Technique 2):

```yaml
spring:
  application:
    name: dynamic-prop-demo
  profiles:
    active: dev

management:
  endpoints:
    web:
      exposure:
        include: refresh,health

# ---------- Optional Cloud Config section ------------
# Uncomment the below if you want to experiment with Technique 3
#cloud:
#  config:
#    uri: http://localhost:8888   # address of your Config Server
#----------------------------------------------------
```

**`AppProps.java`** – see Section 3.2.2.

**`RefreshController.java`** – see Section 3.2.3.

**`DynamicPropsConfig.java`** – see Section 4.2.

**`RuntimePropertyUpdater.java`** – see Section 4.2 (the `setDynamicGreeting` method).

**`DynamicApplication.java`**

```java
package com.example.dynamicprops;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class DynamicApplication {
    public static void main(String[] args) {
        SpringApplication.run(DynamicApplication.class, args);
    }
}
```

**How to run**

```bash
# From the project root
mvn spring-boot:run
```

Then experiment with the three endpoint groups:

| Endpoint group | `curl` example |
|----------------|----------------|
| **Actuator refresh** (Technique 1) | `curl -X POST http://localhost:8080/actuator/refresh` |
| **Update message** (Technique 1) | `curl -X POST "http://localhost:8080/dynamic/update-message?newMessage=New%20Msg"` |
| **Set greeting via property source** (Technique 2) | `curl -X POST http://localhost:8080/runtime/greeting?message=Hello%20Runtime!` |
| **Refresh Cloud Config** (Technique 3) | `curl -X POST http://localhost:8080/actuator/refresh` (after editing the Git repo) |

---  

## 8️⃣ TL;DR – What to remember

| Technique | One‑liner |
|-----------|-----------|
| **`@RefreshScope` + `POST /actuator/refresh`** | Quickest way to reload `@ConfigurationProperties` without restart. |
| **`MutablePropertySources.addFirst(...)`** | Programmatically override any `${…}` at runtime; effective immediately for all beans using `Environment`. |
| **Spring Cloud Config + `/refresh`** | Central Git‑backed config; useful for micro‑service fleets; same refresh endpoint as Technique 1. |
| **Persist changes** | After a runtime change, write the new value back to your config source (Git, DB, YAML file) so it survives a restart. |

Pick the technique that matches your existing infrastructure and the granularity of the properties you need to change. All three can coexist in the same application if you need different parts to be dynamic in different ways.

---  

*Happy coding! May your properties stay fresh without needing a full redeploy.* 🚀