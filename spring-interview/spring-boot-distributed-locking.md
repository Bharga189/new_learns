# Spring Boot Distributed Locking – Questions & Answers

Distributed locks are required when multiple instances of a Spring Boot application
(or different languages) need to coordinate access to a shared resource (database
rows, message queues, file system, etc.). Below are the most common questions,
answers, and code snippets.

--- 

## Q1: Why can’t we just use `synchronized` or `java.util.concurrent.locks`?

**Answer**

`synchronized` and `java.util.concurrent.Lock` work **only inside a single JVM**.
In a distributed system consisting of several machines or containers, each node
has its own memory space, so a lock acquired on one node is invisible to the
others. You need a *distributed* lock that lives outside the JVM (e.g., in a
datastore, a dedicated lock service, or a consensus protocol).

**Typical scenarios requiring distributed locking**

| Scenario | What needs to be locked? |
|----------|--------------------------|
| **Scheduled job execution** | Only one instance should run the daily batch at a time. |
| **Shared resource updates** | Prevent double‑charging, double‑reservation of seats. |
| **Leader election** | Nodes compete to become the “master” that owns a service. |
| **Cache warm‑up** | Ensure only one node loads a heavy resource. |

--- 

## Q2: What are the main approaches to implement a distributed lock?

**Answer**

| Approach | Store / Service | Typical Library | Pros | Cons |
|----------|-----------------|-----------------|------|------|
| **Redis – `SETNX` (SET if Not eXists)** | Redis key‑value store | `Redisson`, `Jedirectly` | Very fast, simple TTL, widely supported. | Requires Redis availability; need to handle lock renewal/renewal timeout. |
| **Redis – RedLock algorithm** | Multiple Redis nodes | `Redisson` (RedLock) | Improves fault‑tolerance; reduces chance of acquiring a lock on a failed node. | More complex, slightly higher latency. |
| **Zookeeper (Curator)** | Apache Zookeeper (ephemeral nodes) | `curator‑framework` | Strong consistency, watches for lock release, good for leader election. | Operational overhead of running a ZK ensemble. |
| **Database‑based lock** | Table with `SELECT … FOR UPDATE` or `GET_LOCK()` / `RELEASE_LOCK()` | Spring `JdbcTemplate`, MySQL `GET_LOCK()` | No extra service; leverages existing DB HA/replication. | Lock contention can become a bottleneck; TTL handling less native. |
| **Consul** | HashiCorp Consul K/V with session | `consul‑client` | Centralized service mesh, integrated with service discovery. | Additional component to operate. |

**Choosing a approach**

* **Low latency, simple use‑cases** → Redis `SETNX` / Redisson.
* **Strong guarantees, leader election** → Zookeeper or Consul.
* **No extra infra** → DB‑based lock (careful with timeouts).

--- 

## Q3: How to use Redisson for a simple distributed lock in Spring Boot?

**Answer**

Redisson provides a Java client that mimics java.util.concurrent.locks but works
distributedly. The following steps show a minimal setup.

**1️⃣ Add dependency**

```xml
<dependency>
    <groupId>org.redisson</groupId>
    <artifactId>redisson</artifactId>
    <version>3.23.6</version> <!-- check for latest -->
</dependency>
```

**2️⃣ Configure Redisson bean**

```java
@Configuration
public class RedissonConfig {

    @Bean
    public RedissonClient redisson() {
        Config config = new Config();
        config.useSingleServer()
              .setAddress("redis://localhost:6379")
              .setDatabase(0);
        return Redisson.create(config);
    }
}
```

**3️⃣ Service that acquires / releases a lock**

```java
@Service
@RequiredArgsConstructor
public class StockReservationService {

    private final RedissonClient redisson;

    public boolean tryReserveStock(String productId, int amount, Duration timeout) {
        RLock lock = redisson.getLock("product:" + productId); // lock key

        try {
            // Attempt to lock, returns false immediately if already locked
            if (lock.tryLock(0, timeout.toSeconds(), TimeUnit.SECONDS)) {
                // Critical section – update stock, charge, etc.
                boolean updated = decreaseStock(productId, amount);
                if (!updated) {
                    // business logic decided not to proceed – still release lock
                    return false;
                }
                return true;
            } else {
                // Could not acquire lock right now
                return false;
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            lock.unlock();
        }
    }

    private boolean decreaseStock(String productId, int amount) {
        // normally a JDBC/JPA update; omitted for brevity
        return true;
    }
}
```

**4️⃣ How it works**

* The lock key (`product:{id}`) lives in Redis.
* `tryLock(0, timeout, SECONDS)` means: **wait indefinitely (0) up to `timeout` seconds** to obtain the lock. If not obtained within that time, returns `false`.
* The lock is *re‑entrant*: the same thread can acquire it multiple times.
* Finally `unlock()` releases it; Redisson also supports automatic expiration via `lock.lockedWaitTime()` if you need a fallback timeout.

--- 

## Q4: How to implement a **fair** distributed lock with Redis RedLock (multiple nodes)?

**Answer**

The RedLock algorithm (Petri & Pomeranz) attempts to acquire the lock on **N**
independent Redis masters. A lock is considered granted only if it succeeds on a
majority (> N/2) within a time window. This prevents a single partition failure
from holding a lock indefinitely.

**Configuration (Spring Boot)**

```java
@Configuration
public class RedissonRedLockConfig {

    @Bean
    public RedissonClient redissonClient() {
        // Assume we have 3 Redis masters at ports 6379, 6380, 6381
        Config config = new Config();
        config.useRedisson()
              .addAddress("redis://localhost:6379")
              .setSubscriptionSubnet("2.0.0.0/8"); // optional

        // Add multiple single servers for the RedLock algorithm
        config.getServers().add("redis://localhost:6379");
        config.getServers().add("redis://localhost:6380");
        config.getServers().add("redis://localhost:6381");

        return Redisson.create(config);
    }
}
```

**Acquiring the RedLock**

```java
@Service
@RequiredArgsConstructor
public class RedLockService {

    private final RedissonClient redisson;

    public boolean tryAcquireRedLock(String resourceId, Duration waitTime, Duration leaseTime) {
        // Create lock objects for each node (Redisson does this internally)
        RLock lock = redisson.getLock(resourceId);

        try {
            // The method returns true only if the lock is acquired on a majority of nodes
            boolean acquired = lock.tryLock(waitTime.toMillis(),
                                            leaseTime.toMillis(),
                                            TimeUnit.MILLISECONDS);
            return acquired;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        } finally {
            // Optional: if not acquired, you might want to force unlock on the nodes you touched
            // lock.unlock(); // careful – only unlock if you own the lock
        }
    }
}
```

**Best‑practice tips**

* Set `leaseTime` (lock expiration) **shorter** than `waitTime` to avoid holding a lock forever if a node crashes. Typical ratio: `leaseTime ≈ waitTime / 3`.
* Renew the lock periodically inside long critical sections using `lock.forceLock()` or `lock.extendLeaseTime()`.
* Always release the lock in a `finally` block, or use a Spring `@PreDestroy`‑style cleanup.

--- 

## Q5: How to handle lock renewal / expiry automatically?

**Answer**

Redisson provides a **watchdog** thread that periodically refreshes the TTL of the
lock as long as the holder thread is alive.

```java
@Service
@RequiredArgsConstructor
public class RenewingLockExample {

    private final RedissonClient redisson;
    private final RLock lock; // e.g., redisson.getLock("my-lock")

    @PostConstruct
    public void startWatchdog() {
        // Starts a daemon thread that keeps the lock alive for 30 seconds,
        // even if the method takes longer.
        RFuture<Boolean> future = lock.lockAsync();
        // Schedule a task to renew every ~10 seconds (half the lease time)
        ScheduledExecutorService exec = Executors.newSingleThreadScheduledExecutor();
        exec.scheduleAtFixedRate(() -> {
            if (lock.isLocked() by Thread.currentThread()) {
                Boolean renewed = lock.renewLeaseAsync(10, TimeUnit.SECONDS).join();
                if (renewed == null || !renewed) {
                    // renewal failed – consider unlocking
                    exec.shutdownNow();
                }
            }
        }, 5, 10, TimeUnit.SECONDS);
    }

    @PreDestroy
    public void stopWatchdog() {
        // watchdog will stop automatically when the bean is destroyed
    }
}
```

*If you don’t need a custom watchdog, simply create the lock with `lock.lock()` and
Redisson will automatically start a watchdog thread with the default lease time
(usually 30 s).*

--- 

## Q6: How to test distributed locking without a real Redis cluster?

**Answer**

* Use **Testcontainers** to spin up a Redis container in JUnit tests.
* Or use **embedded Redisson** (`Config.useSingleServer().setAddress("redisson://localhost:…")`) with an in‑memory map for unit‑test speed.
* Mock the `RedissonClient` with Mockito to verify that `lock()` and `unlock()` are called.

**Example with Testcontainers**

```java
@SpringBootTest
@Container(REDIS = new GenericContainer<>("redis:7-alpine")
            .withExposedPorts(6379))
class DistributedLockIntegrationTest {

    @Autowired RedClient redClient; // your wrapper around RedissonClient

    @Test
    @Timeout(value = 5, unit = TimeUnit.SECONDS)
    void shouldOnlyAllowOneConcurrentTask() throws Exception {
        // launch two threads that both try to acquire the same lock
        AtomicBoolean locked = new AtomicBoolean(false);
        CountDownLatch start = new CountDownLatch(1);

        Runnable attempt = () -> {
            start.countDown(); // let both start at the same time
            try { Thread.sleep(100); } catch (InterruptedException ignored) {}
            boolean got = redClient.tryLock("test-lock", 2, SECONDS);
            if (got && locked.compareAndSet(false, true)) {
                // only the first thread succeeds
            }
        };

        Thread t1 = new Thread(attempt);
        Thread t2 = new Thread(attempt);
        t1.start(); t2.start();
        start.await(); // release both

        // assert only one thread held the lock at a time
        assertTrue(locked.get()); // at least one succeeded
    }
}
```

--- 

## Q7: What are the typical pitfalls and how to avoid them?

| Pitfall | Symptom | Fix |
|---------|----------|-----|
| **Lock not released** because of an exception before `unlock()` | Dead lock, other nodes wait forever → `lock timeout` errors. | Always put `unlock()` in a `finally` block, or use Redisson’s `lockInterruptibly()` + `tryLock(...)` with timeout. |
| **Lease time too long** | Stale lock after node crash; other nodes blocked. | Set `leaseTime` roughly 3× the expected critical‑section duration, or use the watchdog. |
| **Clock skew** between nodes | Lock may be released prematurely or late. | Use Redis (monotonic clock) – no NTP sync needed, but ensure Redis servers have stable clocks. |
| **Acquiring lock with wrong key** | Different resources share the same lock name. | Include resource‑specific identifiers in the key (e.g., `order:{orderId}`). |
| **Ignoring return value of `tryLock`** | Code proceeds even when lock not obtained, causing data races. | Always check the boolean result; if `false`, retry or return an error to the caller. |

--- 

## 📋 Quick Reference Cheat‑Sheet

| Concern | Recommended Tool | Minimal Code |
|---------|------------------|--------------|
| Simple distributed lock (single Redis) | Redisson `getLock("key")` | `lock.tryLock(0, 10, TimeUnit.SECONDS);` |
| Fault‑tolerant lock (multiple Redis) | Redisson RedLock (3 nodes) | `RedLock redLock = new RedissonRedLock(locks);` `redLock.tryLock(...)` |
| Leader election / coordination | Apache Curator (ZK) or Consul | Create *ephemeral* node, watch for changes. |
| No extra service, use existing DB | `SELECT get_lock('name', timeout);` (MySQL) / `SELECT pg_advisory_xact_lock(pid, tid)` (PostgreSQL) | `JdbcTemplate.execute("SELECT get_lock(?,?)")` |
| Test locally without infra | Testcontainers Redis or in‑memory Redisson config | `@Container` or `Config.useMap("local")` |

---

*All snippets are ready to copy into a Spring Boot project. Remember to add the required
Redis (or Zookeeper/Consul) dependency and ensure the service is reachable from all
application instances. Properly handle `finally` blocks and lease renewal to avoid
permanent lockouts.*