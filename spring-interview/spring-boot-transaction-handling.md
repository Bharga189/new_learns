# Spring Boot Transaction Handling – Questions & Answers

This file gathers the most common interview‑ and practice‑level questions about
transaction management in Spring Boot, with concise answers, configuration
details, and executable code snippets.

--- 

## Q1: What is the `@Transactional` annotation and how does it work?

**Answer**

The `@Transactional` annotation marks a method (or class) as participating in a
transaction. When the method exits normally, the transaction is committed; if a
runtime exception (unchecked) or an explicitly declared checked exception is
thrown, the transaction is rolled back.

**Key points**

| Aspect | Detail |
|--------|--------|
| **Default rollback** | Only `RuntimeException`, `Error`, and `ServletException` cause a rollback. |
| **Custom rollback** | `rollbackFor = { Exception.class }` rolls back on any checked exception. |
| **No rollback** | `noRollbackFor = { MyCheckedException.class }` prevents rollback for that exception. |
| **Propagation** | Controls how transaction context propagates to called methods (see Q2). |
| **Isolation** | Defines visibility of changes made by one transaction to others (see Q3). |
| **Timeout** | `timeout = 5` seconds; after that the transaction is rolled back automatically. |
| **Read‑only** | `readOnly = true` hints the persistence layer that the transaction only reads data, enabling optimisations. |

**Minimal example**

```java
@Service
public class OrderService {

    private final OrderRepository repo;
    private final CustomerRepository customers;

    public OrderService(OrderRepository repo, CustomerRepository customers) {
        this.repo = repo;
        this.customers = customers;
    }

    @Transactional // default: rollback on RuntimeException
    public OrderDto placeOrder(Long customerId, List<Item> items) {
        CustomerEntity cust = customers.findById(customerId)
                .orElseThrow(() -> new NotFoundException("customer not found"));

        OrderEntity order = new OrderEntity(cust, items);
        repo.save(order);               // may throw PersistenceException
        // Imagine a call that throws RuntimeException -> transaction rolls back
        validateOrder(order);           // unchecked exception → rollback
        return OrderDto.fromEntity(order);
    }

    private void validateOrder(OrderEntity order) {
        if (order.getTotal() > 1000) {
            throw new IllegalArgumentException("Order too large");
        }
    }
}
```

--- 

## Q2: Transaction propagation modes – which one should I use?

**Answer**

Spring defines six `Propagation` enum values:

| Propagation | Meaning |
|-------------|---------|
| `PROPAGATION_REQUIRED` (default) | Joins existing transaction or creates a new one. |
| `PROPAGATION_REQUIRES_NEW` | Always creates a new transaction; suspends the current one. |
| `PROPAGATION_SUPPORTS` | Executes within a transaction if one exists, otherwise non‑transactional. |
| `PROPAGATION_NOT_SUPPORTED` | Executes non‑transactional; suspends any existing transaction. |
| `PROPAGATION_NEVER` | Throws `IllegalStateException` if a transaction exists. |
| `PROPAGATION_MANDATORY` | Executes only if a transaction exists; throws otherwise. |

**Common scenarios**

* **Order processing** – `REQUIRED`: you want the whole “reserve stock → charge card → create order” as one atomic unit.
* **Read‑only reporting** – `SUPPORTS` or `NOT_SUPPORTED`: you just read data, no need for overhead.
* **Cache‑write through** – `REQUIRES_NEW`: you need to persist cache updates independently of the main business transaction.

**Example – `REQUIRES_NEW` for audit logging**

```java
@Service
public class OrderAuditService {

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void logOrderCreation(Long orderId) {
        AuditLogEntity entity = new AuditLogEntity(orderId, LocalDateTime.now());
        auditLogRepository.save(entity);
    }
}

@RestController
@RequestMapping("/orders")
public class OrderController {

    private final OrderService orderService;
    private final OrderAuditService auditService;

    @PostMapping
    public OrderDto create(@RequestBody CreateCmd cmd) {
        OrderDto dto = orderService.placeOrder(cmd.customerId, cmd.items);
        auditService.logOrderCreation(dto.getId()); // runs in its own transaction
        return dto;
    }
}
```

--- 

## Q3: Isolation levels – how do they affect concurrency?

**Answer**

Isolation determines how changes made by one transaction are visible to other
concurrently running transactions. Spring maps ISO levels to the underlying
database's capabilities.

| Isolation Level | Behaviour |
|-----------------|-----------|
| `ISOLATION_DEFAULT` | Uses database default (usually `READ_COMMITTED`). |
| `ISOLATION_READ_COMMITTED` | The default in most DBs; dirty reads prevented, non‑repeatable reads possible. |
| `ISOLATION_REPEATABLE_READ` | Prevents dirty reads and non‑repeatable reads; phantom inserts may occur (MySQL default). |
| `ISOLATION_SERIALIZABLE` | Strongest; full locking, highest contention, guarantees complete isolation. |

**How to set it**

```java
@Transactional(isolation = Isolation.REPEATABLE_READ)
public void updateStock(Long productId, int delta) {
    productRepository.incrementStock(productId, delta);
}
```

**When to choose**

* **Read‑committed** – most web apps, default fine.
* **Repeatable‑read** – you need to reread the same data set within a transaction (e.g., calculate totals).
* **Serializable** – financial transactions, where any anomaly (phantom reads) is unacceptable; be aware of performance cost.

--- 

## Q4: Programmatic transaction management with `TransactionTemplate`

**Answer**

When you cannot use declarative `@Transactional` (e.g., you need to decide at
runtime whether to commit or rollback), Spring provides `TransactionTemplate`.

**Key methods**

| Method | Description |
|--------|-------------|
| `execute(TransactionCallback)` | Runs code within a transaction; automatically commits on success, rolls back on exception. |
| `execute(TransactionCallbackWithoutResult)` | Same but no return value. |
| `status()` (inside callback) | Access `TransactionStatus` to set rollback only, set timeout, etc. |

**Code snippet – using `TransactionTemplate`**

```java
@Service
@RequiredArgsConstructor
public class ExplicitTransactionService {

    private final TransactionTemplate tx;
    private final OrderRepository orders;
    private final CustomerRepository customers;

    public OrderDto placeOrderSafely(Long customerId, List<Item> items) {
        return tx.execute(status -> {
            // 1️⃣ Look up customer
            CustomerEntity cust = customers.findById(customerId)
                    .orElseThrow(() -> new IllegalArgumentException("unknown customer"));

            // 2️⃣ Create and persist order
            OrderEntity order = new OrderEntity(cust, items);
            orders.save(order);

            // 3️⃣ Simulate a business rule that may want to abort
            if (order.getTotal() > 500) {
                status.setRollbackOnly(); // forces rollback
            }

            // 4️⃣ Return DTO (only visible if no rollback)
            return OrderDto.fromEntity(order);
        });
    }
}
```

**Configuration tip** – By default `TransactionTemplate` uses the same `PlatformTransactionManager` bean that `@Transactional` relies on (usually `DataSourceTransactionManager`).

--- 

## Q5: How to roll back a transaction only for specific checked exceptions?

**Answer**

Add `rollbackFor` (or `noRollbackFor`) to `@Transactional`. Example:

```java
@Transactional(rollbackFor = {DataAccessException.class, ConstraintViolationException.class})
public void transferMoney(String from, String to, BigDecimal amount) {
    // … JDBC / JPA code that may throw checked exceptions
}
```

If you need *fine‑grained* control inside a `TransactionTemplate`, use the
`TransactionStatus` object:

```java
tx.execute(status -> {
    try {
        // business code …
        if (someCondition) {
            status.setRollbackOnly(); // only this transaction rolls back
        }
    } catch (SpecificCheckedException e) {
        status.setRollbackOnly();
    }
});
```

**Important**: Setting `setRollbackOnly` on a `TransactionStatus` *overrides* the
`rollbackFor` attribute; if you set it, the transaction will roll back regardless
of exception type.

--- 

## Q6: What happens when an `@Transactional` method calls another method that
is *not* annotated?

**Answer**

The propagation behavior depends on the outer method's propagation mode:

* **`REQUIRED`** (default) – the inner method *joins* the existing transaction.
  Any `RuntimeException` thrown inside the inner method will cause the outer
  transaction to roll back, even though the inner method has no `@Transactional`.

* **`REQUIRES_NEW`** – the inner method *creates a new* transaction, suspending
  the outer one. The two are independent; a rollback in the inner does **not**
  affect the outer, and vice‑versa.

* **`SUPPORTS`**, **`NOT_SUPPORTED`**, etc. – behave similarly, following the
  propagation rules.

**Illustration**

```java
@Service
public class OuterService {

    @Transactional(propagation = Propagation.REQUIRED)
    public void outerMethod() {
        // this transaction is active
        innerMethod(); // participates in the same tx
        // if innerMethod throws RuntimeException, outer transaction rolls back
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void innerMethod() {
        // new tx, outer is suspended
        // throwing here only rolls back inner tx, outer continues
    }
}
```

--- 

## Q7: How to handle transactions with Spring Data JPA and multiple data sources?

**Answer**

When an application uses more than one `DataSource`, you must associate each
repository (or service) with a specific `EntityManagerFactory` / `TransactionManager`.

**Steps**

1. **Configure multiple `DataSource` beans** (`primary`, `secondary`).
2. **Create `EntityManagerFactory` beans** annotated with `@Primary` and a qualifier.
3. **Create `PlatformTransactionManager` beans** tied to each `EntityManagerFactory`.
4. **Annotate repositories** (`@Repository`) with `@Transactional` and reference the
   correct manager via `@Transactional({TransactionManager.class})` *or* use
   `EntityManager` injection.

**Example – two DS: `master` and `slave`**

```java
@Configuration
public class DataSourceConfig {

    @Bean("masterDataSource")
    @ConfigurationProperties("spring.datasource.master")
    public DataSource masterDataSource() { return DataSourceBuilder.create().build(); }

    @Bean("slaveDataSource")
    @ConfigurationProperties("spring.datasource.slave")
    public DataSource slaveDataSource() { return DataSourceBuilder.create().build(); }

    @Bean("masterEntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean masterEntityManagerFactory(
            EntityManagerFactoryBuilder builder,
            @Qualifier("masterDataSource") DataSource ds) {
        return builder
                .dataSource(ds)
                .packages("com.example.master.entity")
                .persistenceUnit("master")
                .build();
    }

    @Bean("slaveEntityManagerFactory")
    public LocalContainerEntityManagerFactoryBean slaveEntityManagerFactory(
            EntityManagerBuilder builder,
            @Qualifier("slaveDataSource") DataSource ds) {
        return builder
                .dataSource(ds)
                .packages("com.example.slave.entity")
                .persistenceUnit("slave")
                .build();
    }

    @Bean("masterTransactionManager")
    public PlatformTransactionManager masterTransactionManager(
            EntityManagerFactoryBuilder builder,
            @Qualifier("masterEntityManagerFactory") EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }

    @Bean("slaveTransactionManager")
    public PlatformTransactionManager slaveTransactionManager(
            @Qualifier("slaveEntityManagerFactory") EntityManagerFactory emf) {
        return new JpaTransactionManager(emf);
    }
}
```

**Repository example**

```java
@Repository
@Transactional("masterTransactionManager") // or use Qualifier on the annotation
public interface MasterOrderRepository extends JpaRepository<OrderEntity, Long> {
    // all methods use the master EntityManager / transaction manager
}
```

**Service that reads from slave, writes to master**

```java
@Service
@RequiredArgsConstructor
public class OrderReadWriteService {

    private final MasterOrderRepository masterRepo;
    private final SlaveOrderRepository slaveRepo;

    @Transactional("masterTransactionManager") // writes go to master
    public OrderDto create(OrderCmd cmd) {
        OrderEntity e = new OrderEntity(cmd);
        masterRepo.save(e);
        return OrderDto.fromEntity(e);
    }

    @Transactional("slaveTransactionManager") // reads go to slave (usually read‑only)
    public List<OrderDto> listForCustomer(Long customerId) {
        return slaveRepo.findByCustomerId(customerId).stream()
                .map(OrderDto::fromEntity)
                .collect(toList());
    }
}
```

--- 

## Q8: How to ensure a transaction does not timeout in a long‑running process?

**Answer**

* **Break the work into smaller transactions** – each unit of work gets its own
  ` @Transactional` with a reasonable timeout.
* **Use `readOnly = true`** for long selects – the DB may give a longer timeout.
* **Increase the timeout** programmatically:

  ```java
  @Transactional(timeout = 300) // 5 minutes (seconds)
  public void heavyImport() { /* … */ }
  ```

* **Apply `TransactionTemplate` with a custom timeout**:

  ```java
  tx.execute(status -> {
      status.setTimeout(300_000); // 5 minutes in milliseconds
      // …
  });
  ```

* **Avoid holding database locks** for too long; fetch only needed data, process
  in memory, then persist in smaller batches.

* **Consider the "SERIALIZABLE" isolation only when truly necessary**, because it
  can cause timeout exceptions under concurrency.

--- 

## Q9: What is the difference between `@Transactional` on a method vs. on the class?

**Answer**

* **Class‑level** `@Transactional` applies the default propagation (`REQUIRED`) and
  other attributes to *all* public methods of that class **unless** a method
  overrides them with its own annotation.

* **Method‑level** annotation takes precedence for that specific method; it can
  change propagation, isolation, read‑only, timeout, or rollback rules.

* **Private methods** are never proxied, so `@Transactional` on a private method
  has **no effect** – the transactional behaviour is only applied when the
  public method is called through the Spring proxy.

**Illustration**

```java
@Transactional // class-level defaults
@Service
public class UserService {

    @Transactional(propagation = Propagation.REQUIRES_NEW) // overrides for this method only
    public void fireUser(Long id) { /* … */ }

    public void deactivateUser(Long id) { // inherits class‑level settings
        // uses REQUIRED, timeout from class, etc.
    }
}
```

--- 

## Q10: How to test transactional behaviour in unit tests?

**Answer**

* Use `@Rollback(true)` (default) with `@SpringBootTest` or `@TransactionalTestExecution`
  so that each test method rolls back its changes after execution, leaving the
  database unchanged.
* To **persist** data despite the rollback, set `@Rollback(false)`.
* Mock the `PlatformTransactionManager` if you want to test custom transaction
  logic without a real DB.
* Example with JUnit 5:

```java
@SpringBootTest
@Rollback // defaults to true – transaction rolled back after test
class OrderServiceTest {

    @Autowired OrderService service;
    @Autowired OrderRepository repo;

    @Test
    @Rollback(false) // persist changes for inspection
    void shouldPersistOrderWhenValid() {
        OrderDto dto = service.placeOrder(1L, List.of(item));
        assertThat(repo.findById(dto.getId())).isPresent();
    }
}
```

* When testing `TransactionTemplate`, capture the `TransactionStatus` and assert
  `status.isRollbackOnly()`.

--- 

## 📚 Quick Reference Cheat‑Sheet

| Topic | Annotation / API | Typical Usage |
|-------|------------------|---------------|
| Declarative tx | `@Transactional` | Most common; add `rollbackFor`, `propagation`, `isolation`, `timeout`. |
| Propagation | `Propagation.REQUIRED`, `REQUIRES_NEW`, … | Control nesting / independence. |
| Isolation | `Isolation.READ_COMMITTED`, `REPEATABLE_READ`, `SERIALIZABLE` | Concurrency safety. |
| Programmatic | `TransactionTemplate.execute(callback)` | Runtime decision, fine‑grained rollback. |
| Checked‑exception rollback | `@Transactional(rollbackFor = {MyException.class})` | Roll back on specific checked exceptions. |
| Multiple data sources | Separate `EntityManagerFactory` + `PlatformTransactionManager` beans | Different DS for read/write, sharding, etc. |
| Rollback only flag | `status.setRollbackOnly()` (inside callback) | Force rollback regardless of exception. |
| Test support | `@Rollback(true/false)`, `@TransactionalTestExecution` | Keep test DB clean. |

---

*All snippets are ready to copy into a fresh Spring Boot project. Run
`mvn spring-boot:run` (or execute the relevant unit test) to verify the behaviour.*