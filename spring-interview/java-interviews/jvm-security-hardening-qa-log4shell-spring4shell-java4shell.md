# JVM Security Hardening Q&A: Log4Shell, Spring4Shell and Java4Shell

## Overview
Three vulnerabilities, three layers of the stack, one recurring interview question: *"how would you harden a Spring Boot service against this class of bug?"* Log4Shell (CVE-2021-44228) lived in a logging **dependency**, Spring4Shell (CVE-2022-22965) in the **framework's** data binder, and Java4Shell (CVE-2026-114938) in the **JVM's** JIT. Each needs a different inventory, a different mitigation and a different detection signal, and the ordering matters more than the individual fixes.

This page is the short-answer version for interviews, plus the config snippets you would actually ship.

## Key Concepts

| | Log4Shell | Spring4Shell | Java4Shell |
|---|---|---|---|
| CVE | 2021-44228 | 2022-22965 | 2026-114938 |
| Layer | Dependency (`log4j-core`) | Framework (Spring MVC/WebFlux binder) | JVM (HotSpot C2 intrinsic) |
| Root cause | `${jndi:...}` lookup on logged input | Auto-binding of `class.module.classLoader...` | Signed length underflow → all-ones AVX-512 store mask |
| Memory-unsafe? | No — feature misuse | No — feature misuse | **Yes** — heap out-of-bounds write |
| Precondition | Logged attacker input, lookups enabled | JDK 9+, Spring MVC, Tomcat WAR deployment | x86-64 with AVX-512 VBMI, hot decoder |
| Severity | 10.0 | 9.8 | 9.2 (CVSS 4.0) |
| Ends with | JNDI/LDAP fetch → deserialization → RCE | JSP webshell via Tomcat `AccessLogValve` | Controlled heap write → type confusion → RCE |
| Fix | 2.17.1 | Spring 5.3.18 / 5.2.20, Boot 2.6.6 | JDK 17.0.21.1+4, 21.0.13.1+4, 25.0.5.1+4, 27.0.1.1+4 |
| Interim control | `log4j2.formatMsgNoLookups`, remove `JndiLookup` | Binder allow-list / `@InitBinder` | `-XX:-UseBASE64Intrinsics`, `-XX:UseAVX=2` |

The shared lesson: **all three were reachable from a single attacker-controlled string in a request**, and all three were fixable without touching business logic. None of them required the application to do anything unusual.

## Code Example – Log4Shell: remove the lookup path

Disabling message lookups is the smallest change that closes the bug on 2.10–2.14.1:

```properties
# src/main/resources/log4j2.component.properties
log4j2.formatMsgNoLookups=true
```

Where you cannot upgrade immediately, delete the lookup class from the fat jar — the code path cannot exist if the class is gone:

```bash
zip -q -d target/app.jar 'org/apache/logging/log4j/core/lookup/JndiLookup.class'
# verify
unzip -l target/app.jar | grep -c JndiLookup   # -> 0
```

Two things this does **not** fix: anything else that performs JNDI lookups on input, and egress from the JVM. A pod that cannot reach an attacker's LDAP server is not exploitable regardless of version, which is why network policy belongs in the same remediation ticket.

## Code Example – Spring4Shell: allow-list what the binder may touch

The vulnerable pattern is accepting a request body or query parameters into an object with bindable properties and letting Spring walk *any* property path. Disallowing `class` closes the known exploit, but allowing only known fields is the durable fix:

```java
@RestController
class ProfileController {

    @InitBinder("profile")
    void restrictBinding(WebDataBinder binder) {
        binder.setAllowedFields("displayName", "email", "timezone");  // allow-list first
    }

    @PostMapping("/profile")
    Profile update(@Valid @ModelAttribute("profile") Profile profile) {
        return profile;
    }
}
```

`setDisallowedFields("class.*", "Class.*", "*.class.*", "*.Class.*")` is the documented emergency workaround; it blocks today's chain, not the next `ClassLoader`-shaped one. Also worth knowing: the exploit needed a Tomcat WAR deployment running JDK 9+, because it reached Tomcat's `AccessLogValve` to write a JSP — embedded-jar deployments were largely out of reach, but the binder flaw itself was not Tomcat-specific.

## Code Example – Java4Shell: inventory the runtime, not the source

No dependency scanner will find this one, because nothing in your build changed. Ask every running JVM what it is:

```bash
# Which runtime is each container actually running?
for c in $(docker ps -q); do
  printf '%s  ' "$c"
  docker exec "$c" java -version 2>&1 | head -1
done

# Per-process confirmation, including the mitigation flags
jcmd <PID> VM.version
jcmd <PID> VM.flags -all | grep -E 'UseBASE64Intrinsics|UseAVX'
```

If a host is patched but the process was not restarted, the old stub is still live — `jcmd <PID> VM.version` is the only trustworthy answer, not `java -version` on `PATH`.

## Explanation

### Q: What do the three names actually have in common?

Only the naming convention, which is a marketing artefact rather than a taxonomy. Log4Shell is JNDI injection — a logging library evaluating `${jndi:ldap://...}` inside a message that contains attacker data. Spring4Shell is mass assignment — the data binder walking `class.module.classLoader.resources.context.parent.pipeline.first.pattern` and writing configuration to Tomcat. Java4Shell is a genuine memory-safety bug — a length underflow in an assembly intrinsic. Grouping them is useful for incident response ("does my stack have the class of bug?") and misleading for root-cause analysis.

### Q: Why is the JVM-layer bug different in kind?

Because the other two are *application-visible*: you can see the dependency in the build file, you can see the controller in the source, and you can test the endpoint. Java4Shell requires no code change, no unusual usage and no new dependency. It ships inside the base image, affects every application on that runtime, and depends on the host CPU. Your SBOM lists `openjdk17` as an opaque leaf; nothing in CI runs on AVX-512 hardware by default, so no test ever exercises the vulnerable path.

That combination — fleet-wide blast radius, invisible to source review, hardware-gated — is why it rated 9.2 despite needing a specific CPU.

### Q: If Java is memory-safe, how did an out-of-bounds write happen?

Java's memory safety is a property of code the JIT can *see*. An intrinsic is the opposite: C2 replaces the Java body with a hand-written stub and must trust it to honour the same contract — same result, same exceptions, no writes past the promised length. The Base64 stub broke that contract. There was no bounds check to bypass at the store; the check that failed was an arithmetic assumption inside the stub. The full mechanism is in `jvm-c2-intrinsics-and-java4shell.md`.

### Q: Which versions do I check, and where?

Three separate inventories, because they fail independently:

1. **Dependencies** — SBOM/SCA for `log4j-core` (needs 2.17.1+; 2.15/2.16 were interim).
2. **Framework** — the Spring Boot BOM version, since the transitive Spring Framework version is what matters (Boot 2.6.6+ / 2.5.12+).
3. **Runtime** — the base image digest *and* the running process. Rebuilding a container does not restart it, and a patched host JDK does not affect a container that bundles its own.

### Q: What do I do today if I cannot patch?

- **Log4Shell** — `log4j2.formatMsgNoLookups=true`, remove `JndiLookup.class`, block egress, and remember that remote `trustURLCodebase` has defaulted to `false` since 8u191/7u201/11.0.1, which raises the bar but does not remove the bug (local factory classes and deserialization remain).
- **Spring4Shell** — binder allow-list, and if that cannot ship, the `@InitBinder` block plus WAF rules on `class.module`.
- **Java4Shell** — `-XX:-UseBASE64Intrinsics` (narrow) or `-XX:UseAVX=2` (broad). Put them in `JAVA_TOOL_OPTIONS` only if the whole fleet is x86-64; `-XX:UseAVX=2` makes native ARM64 JVMs fail to start.

### Q: Do WAF rules help?

For the first two, yes — the payloads are distinctive strings (`jndi:`, `${`, `class.module.classLoader`), and virtual patching bought real time in 2021 and 2022. For Java4Shell, no: the trigger is a syntactically valid Base64 token that any decoder would accept as input. There is nothing to pattern-match, which is exactly why the fix had to be a runtime upgrade or flag.

### Q: How would you detect an attempt?

| Bug | Signal |
|---|---|
| Log4Shell | `jndi:` / `${` in log lines, outbound LDAP/RMI/DNS from app pods, unexpected JNDI factory loads |
| Spring4Shell | Requests containing `class.module.classLoader`, new `.jsp` files in a deployed WAR, Tomcat access-log config changes |
| Java4Shell | Spikes of `IllegalArgumentException` from Base64 decodes per client, GC crashes in services that previously ran clean, OOM without allocation growth |

The Java4Shell signal is weak on purpose: the decoder still rejects malformed input, and the only difference is that memory was corrupted before the exception. Treat "decode failures concentrated on one client" as worth a look rather than proof.

### Q: What should the patch-priority model be?

CVSS alone misranks all three. Use **exposure × reachability × blast radius**: is the path pre-auth, is the vulnerable code actually on the request path, and how many services share the runtime. Java4Shell is pre-auth for token-consuming gateways and zero for a service on ARM64 or Java 11 — same CVE, very different urgency. Log4Shell was the opposite lesson: it was trivially reachable (any logged header) and universally deployed, which is why it became a weekend-long emergency.

### Q: What is the one-line interview answer?

"Log4Shell was a library feature evaluating input, Spring4Shell was a framework feature walking input, and Java4Shell was the JIT trusting a stub with input. Patch the layer each one lives in, and verify the *running* artifact — not the build file."

## Related Tips

- **Never let a mitigation live only in a Dockerfile.** Flags and env vars must be asserted at runtime (`jcmd ... VM.flags -all`), because the common failure in all three incidents was "patched image, old process".
- **Distinguish memory safety from injection.** Log4Shell and Spring4Shell are defeated by removing the dangerous feature; Java4Shell is defeated only by removing the vulnerable code path or upgrading the VM.
- **Hardware-dependent bugs break CI assumptions.** If every build agent is ARM64 or pre-Ice-Lake, the vulnerable branch is never executed. Keep at least one x86-64 AVX-512 runner for security regression tests of native/JIT paths.
- **Prefer allow-lists to deny-lists** for binding, and prefer "delete the class" to "set a flag" when you cannot upgrade — flags have a habit of being copied into a config that later gets lost.
- **Cross-reference**: `jvm-c2-intrinsics-and-java4shell.md` for the bug, `jvm-java4shell-exploitation-chain.md` for why the impact reached RCE.

---
*File: `jvm-security-hardening-qa-log4shell-spring4shell-java4shell.md`*
