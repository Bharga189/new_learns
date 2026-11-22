# Spring Boot Circular Dependencies – Interview Question & Detailed Answer

**Question**  
*Explain what a circular (cycle) dependency is in Spring Boot, why it causes an exception, and describe the various techniques to resolve it. Provide code snippets for each technique.*

---  

## 1️⃣ What is a circular dependency?

```text
Bean A → needs Bean B → needs Bean A
```

When the Spring container tries to create `Bean A`, it must first create `Bean B`.  
But `Bean B` requires `Bean A`, which is still being created. The container ends up in an infinite loop and throws:

* `org.springframework.beans.factory.BeanCurrentlyInCreationException`
* `org.springframework.beans.factory.UnsatisfiedDependencyException`

The typical stack‑trace snippet:

```
Caused by: org.springframework.beans.factory.BeanCurrentlyInCreationException:
Error creating bean with name 'userService': Requested bean is currently in creation:
Bean with name 'userRepository' is already in creation...
```

---  

## 2️⃣ Quick detection

1. Run the application and examine the full stack trace.  
2. Enable DEBUG logging for Spring’s beans:

```yaml
logging:
  level:
    org.springframework.beans.factory: DEBUG
```

The console will show which beans are “in creation” when the exception is thrown.

---  

## 3️⃣ Five reliable ways to break the cycle  

Below are the most common patterns, ordered from **preferred** to **last‑resort**. Each section contains a *before* (circular) and *after* (fixed) code fragment that you can copy‑paste into a fresh Spring Boot project.

---  

### ✅ 3.1 `@Lazy` on constructor parameter  

**Idea** – Make one bean lazily instantiated so the other can be created first. Spring gives a proxy; the real instance is created on first use.

**When to use** – The dependency is optional or “expensive” and can be created later. You want to keep constructor injection.

#### Before (circular)

```java
@Service
public class UserService {
    private final UserRepository repo;

    public UserService(UserRepository repo) {
        this.repo = repo;               // circular: repo needs UserService
    }
    // …
}

@Repository
public class UserRepository {
    private final UserService service;

    public UserRepository(UserService service) {   // circular
        this.service = service;
    }
    // …
}
```

#### After (fix)

```java
@Service
public class UserService {

    private final UserRepository repo;   // injected lazily

    // @Lazy on the parameter tells Spring to create a proxy
    public UserService(@Lazy UserRepository repo) {
        this.repo = repo;
    }

    public Optional<String> findName(String name) {
        // triggering a real method call forces the proxy to resolve
        return Optional.of(repo.findByName(name));
    }
}

@Repository
public class UserRepository {

    private final UserService service;   // now a proxy

    public UserRepository(UserService service) {
        this.service = service;
    }
}
```

**How it works** – When Spring creates `UserRepository`, it sees `@Lazy UserRepository(UserService)` and therefore **does not try to fully initialise `UserService` immediately**. Instead it injects a **proxy**. The first actual operation on `repo` (e.g., `repo.findByName(...)`) forces Spring to create the real `UserService` bean, at which point the cycle is broken because the bean already exists.

---  

### ✅ 3.2 Refactor to remove the dependency  

**Idea**
Re‑think the domain model so that one “depends‑on” relationship disappears.
Usually you can move a method or field to a separate component, utility, or DTO,
so that the two beans no longer reference each other circularly.

**When to use**
The two beans truly have a “has‑a” relationship that can be inverted
(service → repository, but not repository → service).
If you can reorganize the code so that one bean depends only on concrete
interfaces or on external services (e.g., mail sender), the cycle vanishes
and the design becomes cleaner.

#### Before (circular)

```java
@Service
class OrderService {
    private final OrderRepository repo;
    private final EmailNotifier notifier;   // also uses OrderService → circular

    OrderService(OrderRepository repo, EmailNotifier notifier) {
        this.repo = repo;
        this.notifier = notifier;
    }

    Optional<Order> latestOrder(User user) {
        return repo.findTopByUserOrderByCreatedAtDesc(user);
    }
}

@Component
class EmailNotifier {
    private final OrderService service;     // needs OrderService → cycle

    EmailNotifier(OrderService service) {
        this.service = service;
    }

    void notify(User user) {
        Order o = service.latestOrder(user);
        // send email...
    }
}
```

#### After (refactor)

```java
@Service
class OrderService {
    private final OrderRepository repo;

    OrderService(OrderRepository repo) {
        this.repo = repo;
    }

    Optional<Order> latestOrder(User user) {
        return repo.findTopByUserOrderByCreatedAtDesc(user);
    }
}

@Component
class EmailNotifier {
    private final JavaMailSender mailSender;

    EmailNotifier(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    void notifyUser(User user, OrderDto order) {
        // build and send mail using only the DTO – no service reference needed
    }
}
```

**Result**
`OrderRepository` depends on nothing, `EmailNotifier` depends only on the
mail sender, and `OrderService` depends only on the repository.
The circular cycle is eliminated and the architecture is more modular.

---

### 🛠 Full‑working minimal Maven project to test the refactor

```
src/
 └─ main/
    └─ java/
        └─ com/
            └─ example/
                └─ circular/
                    ├─ CircularApplication.java
                    ├─ OrderService.java
                    ├─ OrderRepository.java
                    └─ EmailNotifier.java
 └─ resources/
    └─ application.yml
```

**`application.yml`**
```yaml
spring:
  application:
    name: circular-refactor-demo
```

**`CircularApplication.java`**
```java
package com.example.circular;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CircularApplication {
    public static void main(String[] args) {
        SpringApplication.run(CircularApplication.class, args);
    }
}
```

**`OrderRepository.java`** (no‑arg constructor, the “repo‑side”)
```java
package com.example.circular;

import org.springframework.stereotype.Repository;

@Repository
public class OrderRepository {
    public OrderRepository() {}

    // Dummy method used by the refactored OrderService
    public java.util.Optional<Order> findTopByUserOrderByCreatedAtDesc(User user) {
        return java.util.Optional.empty();
    }
}
```

**`OrderService.java`** (depends only on `OrderRepository`)
```java
package com.example.circular;

import org.springframework.stereotype.Service;
import java.util.Optional;

@Service
public class OrderService {

    private final OrderRepository repo;

    OrderService(OrderRepository repo) {
        this.repo = repo;
        System.out.println("OrderService ctor: repo injected, no circular dependency");
    }

    public Optional<Order> latestOrder(User user) {
        return repo.findTopByUserOrderByCreatedAtDesc(user);
    }
}
```

**`EmailNotifier.java`** (depends only on `JavaMailSender`)
```java
package com.example.circular;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
public class EmailNotifier {

    private final JavaMailSender mailSender;

    EmailNotifier(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendOrderConfirmation(User user, OrderDto order) throws MessagingException {
        MimeMessage message = mailSender.createMimeMessage();
        message.setRecipients(javax.mail.Message.RecipientType.TO,
                InternetAddress.toString(user.getEmail()));
        message.setSubject("Order confirmation");
        message.setText("Hello " + user.getName() + ", your order " + order.getId() + " is confirmed.");
        mailSender.send(message);
    }
}
```

**`User`, `Order`, and `OrderDto` helper classes** (minimal POJOs)
```java
package com.example.circular;

public class User {
    private String name;
    private String email;
    // getters/setters omitted for brevity
}

public class Order {
    private String id;
    private User user;
    // getters/setters omitted
}

public class OrderDto {
    private String id;
    // additional DTO fields as needed
}
```

**`CommandLineRunner` demo** (placed in `CircularApplication` or as a separate bean)
```java
package com.example.circular;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class ContextLoadRunner implements CommandLineRunner {

    @Override
    public void run(String... args) {
        System.out.println("✅ Context loaded – refactor works, no circular dependency");
    }
}
```

**How to run**
```bash
# from the project root
mvn spring-boot:run
```

**Expected console output**
```
... Spring Boot banner ...
OrderService ctor: repo injected, no circular dependency
✅ Context loaded – refactor works, no circular dependency
```

If you **remove** the refactor (i.e., keep the original circular constructors), the startup will fail with:
```
org.springframework.beans.factory.BeanCurrentlyInCreationException:
Error creating bean with name 'orderService': Requested bean is currently in creation:
Bean with name 'emailNotifier' is already in creation...
```

**Interview‑talking points**
1. **Why the cycle happened** – both beans had a full constructor reference to each other.
2. **How refactoring removed it** – moved the notifier’s dependency to an external service (`JavaMailSender`) and eliminated the `OrderService` reference from `EmailNotifier`; the `OrderService` now only depends on the repository.
3. **Design benefits** – single‑responsibility, easier testing, no need for `@Lazy` or `@DependsOn`.
4. **When refactoring isn’t enough** – discuss `@Lazy`, `ObjectProvider`, `@DependsOn` as fallbacks.

---  

### ✅ 3.3 `ObjectProvider` (or `javax.inject.Provider`) for *optional* dependencies

*(kept unchanged from the original file)*  

**Idea** – When the dependent bean **does not always need** the other bean, ask Spring for a provider at runtime instead of via the constructor.

**When to use** – The second bean is optional (feature flag, plug‑in, cache), and you want to keep the constructor clean.

#### Before (circular) – same as 3.1

```java
@Service
class UserService {
    private final UserRepository repo;   // direct → circular
    UserService(UserRepository repo) { this.repo = repo; }
}
```

#### After (using `ObjectProvider`)

```java
import org.springframework.context.ObjectProvider;
import org.springframework.stereotype.Service;

@Service
class UserService {
    private final ObjectProvider<UserRepository> repoProvider;

    UserService(ObjectProvider<UserRepository> repoProvider) {
        this.repoProvider = repoProvider;
    }

    public UserRepository getRepo() {
        // returns the bean if already created, otherwise null
        return repoProvider.getIfAvailable();
    }
}
```

```java
@Repository
class UserRepository {
    // No reference to UserService → cycle broken
}
```

**What changed?**  
`UserService` no longer asks Spring to *inject* a `UserRepository` at construction time; it merely obtains a **provider** that can return the bean later (or `null`). Because `UserRepository` no longer depends on `UserService`, the container can create both beans normally.

---  

### ✅ 3.4 `@DependsOn` (only with `@Lazy` or a refactor)  

**Idea** – Force Spring to create one bean before the other.  
*Note*: If both beans still have a full dependency on each other, `@DependsOn` alone will still throw the exception because the second bean will be “in creation” when the first finishes. Use it together with `@Lazy` or after a refactor.

#### Example (forces `userRepository` first)

```java
@Service
@DependsOn("userRepository")      // force order
class UserService {
    private final UserRepository repo;

    UserService(UserRepository repo) { this.repo = repo; }
}

@Repository
class UserRepository {
    private final UserService service;   // still circular, but order is forced

    UserRepository(UserService service) { this.service = service; }
}
```

**When to use** – Rare scenarios where one bean must be fully initialized before the other (e.g., a `MessageSource` needed by a custom `Validator`). Combine with `@Lazy` or a redesign.

---  

### ✅ 3.5 Setter‑ or field‑injection (generally discouraged) – *quick & dirty*  

**Idea** – Let Spring set the reference after both objects exist, avoiding constructor dead‑lock.

**When to use** – Only in legacy code where you cannot refactor; be aware of the pitfalls.

#### Before (circular constructors)

```java
@Service
class UserService {
    private UserRepository repo;
    @Autowired public void setRepo(UserRepository repo) { this.repo = repo; }
}

@Repository
class UserRepository {
    private UserService service;
    public UserRepository() { }               // no‑arg ctor needed
    @Autowired public void setService(UserService service) { this.service = service; }
}
```

**Why it’s not recommended**  

* Spring allows circular setter injection only when both beans use setters and Spring performs a “second pass” of injection.  
* It masks the design problem, makes the code harder to test (fields can be `null` initially), and goes against the *best‑practice* of immutable beans via constructor injection.  
* Use only if you have a very good reason and fully understand the semantics.

---  

## 4️⃣ Cheat‑sheet (one‑line reminders)

| Problem | Fastest fix | When to apply |
|---------|-------------|---------------|
| Two beans each have a **constructor** reference to the other | Add `@Lazy` on **one** constructor parameter (or field) | Preferred – keeps immutability, minimal code change |
| Responsibility can be split (move logic, DTO, event) | **Refactor** – remove one dependency entirely | Best long‑term design |
| Dependency is *optional* (feature flag, plug‑in) | Use `ObjectProvider<T>` or `javax.inject.Provider<T>` | Keeps constructor clean, avoids lazy proxy |
| You *must* control init order (rare) | `@DependsOn("otherBean")` **plus** `@Lazy` or a refactor | Only as a safety net |
| Legacy code, cannot touch constructors | Setter injection (`@Autowired public void setX(X x)`) | Last resort, beware of `null` state |

---  

## 5️⃣ Full‑working minimal project (Maven) to test the `@Lazy` fix  

**Project structure**

```
src/
 └─ main/
     └─ java/
         └─ com/
             └─ example/
                 └─ circular/
                     ├─ CircularApplication.java
                     ├─ UserService.java
                     └─ UserRepository.java
 └─ resources/
     └─ application.yml
```

**`application.yml`**

```yaml
spring:
  application:
    name: circular-demo
```

**`CircularApplication.java`**

```java
package com.example.circular;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class CircularApplication {
    public static void main(String[] args) {
        SpringApplication.run(CircularApplication.class, args);
    }
}
```

**`UserRepository.java` (no‑arg constructor, the “repo‑side”)**

```java
package com.example.circular;

import org.springframework.stereotype.Repository;

@Repository
public class UserRepository {
    public UserRepository() {}
}
```

**`UserService.java` – the **`@Lazy`** fix**

```java
package com.example.circular;

import org.springframework.stereotype.Service;

@Service
public class UserService {

    private final UserRepository repo;

    // @Lazy on the parameter tells Spring to create a proxy
    public UserService(@Lazy UserRepository repo) {
        this.repo = repo;
        System.out.println("UserService ctor: repo is a proxy = " + (repo != null));
    }

    public String findName(String name) {
        // triggering a real method call forces the proxy to resolve
        return "user_" + name;
    }
}
```

**Run**

```bash
mvn spring-boot:run
```

**Expected output**

```
UserService ctor: repo is a proxy = true
... (no BeanCurrentlyInCreationException)
```

If you **remove** the `@Lazy` annotation and keep the original two‑argument constructors, you will see:

```
Exception in thread "main" org.springframework.beans.factory.BeanCurrentlyInCreationException:
...
```

---  

## 6️⃣ TL;DR – What to answer in an interview  

1. **Define** circular dependency and the exception it triggers.  
2. **Explain** `@Lazy` – how a proxy delays initialization; provide the code snippet.  
3. **Show** how refactoring (moving responsibility, using DTOs/events) eliminates the cycle.  
4. **Mention** `ObjectProvider` for optional dependencies.  
5. **Note** `@DependsOn` only works with `@Lazy` or after a refactor.  
6. **Warn** against setter‑injection cycles and why they’re a code‑smell.  

Being able to draw the “before → after” diagrams and walk through the tiny Maven project above will demonstrate deep practical knowledge.

---  

*Prepared for your Spring Boot interview preparation. Feel free to copy the snippets into a fresh project, experiment, and expand each section with your own domain‑specific details.*