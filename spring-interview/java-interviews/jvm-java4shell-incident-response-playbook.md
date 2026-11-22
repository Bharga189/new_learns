# JVM Security: Java4Shell Incident-Response Playbook for a Spring Boot Fleet

## Overview
Java4Shell (CVE-2026-114938) is awkward to respond to because the triggering request is **valid-looking**: a Base64 token with a malformed tail is decoded, the decoder throws `IllegalArgumentException` as designed, and the only anomaly is that 62 bytes were written out of bounds first. There is no malicious string in the logs, no new dependency in the build, and no signature any WAF will match. Detection therefore has to come from the runtime and from statistical behaviour, not from payload inspection.

This playbook assumes a Spring Boot fleet on containers, and sequences the response: **detect → scope → contain → eradicate → recover → learn**, with the evidence capture and verification steps that are usually skipped under pressure. It complements `jvm-c2-intrinsics-and-java4shell.md` (the bug) and `jvm-java4shell-exploitation-chain.md` (why the impact reaches RCE).

## Key Concepts

### Phase summary

| Phase | Goal | Primary artefact |
|---|---|---|
| Detect | Establish that the vulnerable path ran | Decode-exception spikes, `hs_err_pid*.log`, restart counts |
| Scope | Which processes, which builds, which entry points | `jcmd VM.version` per process, base image digest |
| Contain | Stop the write before patching is possible | `-XX:-UseBASE64Intrinsics` + restart, or remove the decode surface |
| Eradicate | Get the fixed build running everywhere | Rebuilt images, rolling restart, verified build strings |
| Recover | Decide whether to treat it as a compromise | Session/token revocation, credential rotation, host rebuild |
| Learn | Close the CI and inventory gaps that hid it | x86-64 AVX-512 runner, runtime assertion at startup |

### Signals, ranked by strength

| Signal | Strength | Notes |
|---|---|---|
| `hs_err_pid*.log` with a stub frame for the Base64 decoder | Strong | Corrupted heap surfacing as a segfault, often during GC |
| Restart loop / `CrashLoopBackOff` with no OOM and no recent deploy | Strong | Same cause, seen from the orchestrator |
| Decode exceptions clustered on one client or one token endpoint | Medium | Could be fuzzing, a broken client, or the probing phase |
| Unexplained heap growth or OOM without traffic growth | Medium | Corrupted length fields can make arrays report huge sizes |
| Outbound connections from the JVM to unfamiliar hosts | Medium | Post-exploitation, not the bug itself |
| New or modified files inside a deployed WAR | Medium | Framework-specific RCE artefact, not JVM-specific |

### Why "it only throws an exception" is not containment

Every exploit step runs *before* the Java exception. The store is native, already committed to memory; unwinding Java frames does not undo it. An application that catches the decode failure, logs at DEBUG and returns 400 continues on a corrupted heap — and a heap that survives the write can still be exploited later through the arrays the attacker already corrupted.

## Code Example – Fleet exposure check

Do not trust `java -version` on the host or in the Dockerfile. Ask each **process**:

```bash
#!/usr/bin/env bash
set -uo pipefail
FIXED='17\.0\.21\.1|21\.0\.13\.1|25\.0\.5\.1|27\.0\.1\.1'   # fixed builds end in .1

for ns in $(kubectl get ns -o jsonpath='{.items[*].metadata.name}'); do
  for pod in $(kubectl -n "$ns" get pods -o jsonpath='{.items[*].metadata.name}'); do
    runtime=$(kubectl -n "$ns" exec "$pod" -- jcmd 1 VM.version 2>/dev/null | grep -i 'openjdk\|java' | head -1)
    [ -z "$runtime" ] && continue
    if ! grep -Eq "$FIXED" <<<"$runtime"; then
      printf 'VULNERABLE  %s/%s  %s\n' "$ns" "$pod" "$runtime"
    else
      printf 'fixed       %s/%s  %s\n' "$ns" "$pod" "$runtime"
    fi
  done
done
```

Two caveats. `jcmd 1` assumes PID 1 is the JVM — true for a plain `java -jar` image, false when a shell wrapper or `tini` is PID 1, so fall back to listing `jcmd` without arguments. And a container running an old image reports the old build even if the host JDK was patched, which is exactly the case this script is meant to catch.

## Code Example – Fail-fast startup guard in Spring Boot

A patched base image is a process property, not a repository property. Make the application refuse to start on a runtime that is not explicitly approved:

```java
@Component
class RuntimeGuard {

    private static final Logger log = LoggerFactory.getLogger(RuntimeGuard.class);

    private final List<String> allowed;

    RuntimeGuard(@Value("${app.runtime.allowed-versions}") List<String> allowed) {
        this.allowed = allowed;
    }

    @PostConstruct
    void verify() {
        String runtime = System.getProperty("java.runtime.version");
        boolean ok = allowed.stream().anyMatch(runtime::startsWith);
        log.info("java.runtime.version={} approved={}", runtime, ok);
        if (!ok) {
            throw new IllegalStateException(
                "Refusing to start on unapproved JVM " + runtime + "; allowed prefixes " + allowed);
        }
    }
}
```

```yaml
app:
  runtime:
    allowed-versions: "17.0.21.1,17.0.22,21.0.13.1,21.0.14,25.0.5.1,25.0.6"
```

Update the allow-list with each patch cycle. The guard is deliberately blunt: it is easier to review a list of approved runtime prefixes than to encode every vulnerable range, and it fails closed — a new JDK cannot reach production by accident.

## Code Example – Capture evidence before you restart

Restarting destroys the only copy of the corrupted heap. Spend two minutes first:

```bash
PID=$(pgrep -f 'java .*\.jar' | head -1)
OUT=/var/tmp/ir-$(date +%s); mkdir -p "$OUT"

jcmd "$PID" VM.version            > "$OUT/version.txt"
jcmd "$PID" VM.flags -all         > "$OUT/flags.txt"
jcmd "$PID" VM.command_line       > "$OUT/cmdline.txt"
jcmd "$PID" Thread.print           > "$OUT/threads.txt"
jcmd "$PID" GC.class_histogram     > "$OUT/histogram.txt"
jcmd "$PID" GC.heap_dump "$OUT/pre-restart.hprof" || echo 'heap dump failed (expected if heap is corrupt)'

find / -maxdepth 4 -name 'hs_err_pid*.log' -newermt '-7 days' -exec cp {} "$OUT/" \; 2>/dev/null
```

Order matters: flags and version are cheap and always succeed; the thread dump can hang on a wedged JVM, so time-box it; the heap dump is the most likely to crash the process, so take it last. If the pod is already crash-looping, copy `/var/log` out of the previous container with `kubectl logs <pod> --previous` and `kubectl cp` from the node if the container filesystem is gone.

## Explanation

### Phase 1 – Detect

Start from the crash side, because it is the only high-confidence signal. An `hs_err_pid*.log` from a Java4Shell-related crash typically shows `SIGSEGV` in generated code with `Problematic frame: v  ~StubRoutines::base64_decode` (the `v` prefix means JIT or stub code, not a Java frame), and a Java stack that reaches `java.util.Base64$Decoder.decode` from an application handler. A GC thread crashing while scanning an object with an implausible length is the other common shape.

Then look at behaviour. Query decode failures per client and per route:

```bash
# Any log store will do; the shape is what matters
kubectl logs -l app=gateway --since=24h \
  | grep -i 'base64' | grep -i 'IllegalArgumentException' \
  | awk '{print $1}' | sort | uniq -c | sort -rn | head
```

A spike on one client against one token-consuming endpoint is worth investigating; a fleet-wide trickle is usually normal client noise. Also check restart counts and `CrashLoopBackOff` pods with no corresponding deploy, and diff OOM events against traffic — a length-corrupted array can make a small object claim gigabytes.

### Phase 2 – Scope

Build three lists: **vulnerable builds**, **exposed entry points**, **AVX-512 hosts**.

- *Builds*: run the fleet check above. Fixed builds are 17.0.21.1+4, 21.0.13.1+4, 25.0.5.1+4, 27.0.1.1+4. Java 8 and 11 are not affected.
- *Entry points*: grep the source and gateway config for `Base64.getDecoder()` and `getUrlDecoder()` on request data — JWT libraries, session cookies, `Authorization` headers you decode yourself, signed-URL parameters, and anything calling `Base64Utils`. Note that many frameworks use their own decoders (Tomcat's Basic-auth decoder is one), so a `Base64` in a config file is not proof of a surface, and its absence is not proof of safety.
- *Hosts*: all four CPU features are required (`avx512f`, `avx512bw`, `avx512vbmi`, `bmi2`). A fleet that is entirely ARM64 or pre-Ice-Lake is not exploitable, which changes urgency but not the patch plan.

The JIT requirement is part of scoping: the decoder must have reached C2, so long-running services that decode on every request are the realistic targets, while a batch job that decodes once will not be.

### Phase 3 – Contain

Choose the first option that you can complete within your incident SLA:

1. **Roll the fixed build.** Rebuild images (do not just update the host JDK), deploy canary first, then roll. Verify with `jcmd VM.version` *inside* the new pods — not with `kubectl describe image`.
2. **Add the narrow flag and restart.** `-XX:-UseBASE64Intrinsics` keeps the Java decode loop and removes the intrinsic. It costs Base64 throughput on hot paths and nothing else.
3. **Add the broad flag and restart.** `-XX:UseAVX=2` disables AVX-512 entirely. It is x86-64 only — native ARM64 JVMs reject the flag and will not start — so never put it in a shared `JAVA_TOOL_OPTIONS` for a multi-architecture fleet.
4. **Remove the surface.** If you cannot restart at all, move the decode behind authentication at the edge, disable the affected endpoints, or rate-limit them hard. This does not fix the bug; it removes pre-auth reachability, which is what the published exploitation chains need.

Flags are read at JVM startup, so **every containment option except option 4 requires a restart**. A flag written into a ConfigMap that has not been rolled out is not a mitigation.

### Phase 4 – Eradicate

Rebuild from a patched base image, pin the digest, and keep the startup guard's allow-list in sync. If you used a flag as a stopgap, decide explicitly whether to remove it after the upgrade: leaving `-XX:-UseBASE64Intrinsics` in place silently taxes every Base64-heavy endpoint, and leaving `-XX:UseAVX=2` in place disables AVX-512 for the whole JVM, which can show up later as an unexplained throughput regression.

### Phase 5 – Recover and verify

Treat "the decoder threw an exception" as *possible compromise*, not as a blocked attempt. If the corrupted-heap indicators are present (crash with a Base64 stub frame, impossible array lengths, unexplained restarts), assume code execution may have occurred:

- rotate JWT signing keys and session secrets — a heap disclosure can expose them;
- invalidate sessions and refresh tokens issued before containment;
- review egress from the affected pods for the exposure window;
- diff the deployed application files for unexpected additions;
- rebuild the affected containers from clean images rather than patching in place.

Verification is a runtime assertion, not a ticket status:

```bash
kubectl exec deploy/gateway -- jcmd 1 VM.version | grep -E '17\.0\.21\.1|21\.0\.13\.1|25\.0\.5\.1|27\.0\.1\.1'
kubectl exec deploy/gateway -- jcmd 1 VM.flags -all | grep -E 'UseBASE64Intrinsics|UseAVX'
```

### Phase 6 – Learn

The gaps that make this incident hard are structural: the JDK is not in the SBOM in any useful form, CI runs on hardware that never selects the vulnerable branch, and nothing asserts which runtime a process is actually using. Close them with a startup allow-list (above), an x86-64 AVX-512 runner for security regressions, and a runtime inventory that is refreshed on every deploy rather than on every audit.

### What not to do

- **Do not grep logs for an exploit string.** The payload is valid Base64; there is nothing to find.
- **Do not restart first and investigate later.** The heap is the evidence.
- **Do not trust `java -version`.** It reports the first JVM on `PATH`, not the one serving traffic.
- **Do not conclude "not exploitable" from "no crash".** A write into free heap space is silent until a later collection or allocation reuses it.
- **Do not deploy `-XX:UseAVX=2` fleet-wide without checking architecture.** On ARM64 the JVM exits at startup, which turns a security incident into an availability incident.

## Related Tips

- **Interview framing**: "How would you respond to a JVM CVE in a container fleet?" — inventory the *process* runtime, contain with a flag plus restart, verify with `jcmd`, and only then patch; the ordering is what separates a controlled response from a rolling outage.
- **The 400 response is not a fix**: any handler that catches `IllegalArgumentException` from a decoder and continues is running on a heap the attacker may already have shaped.
- **Evidence has a short half-life**: crash-looping pods evict previous containers, and restarts erase the heap. Capture `hs_err`, flags, version and a heap dump before remediation.
- **Containment is per-process, not per-image**: rebuilding an image and forgetting `kubectl rollout restart` leaves the vulnerable stub live — the same mistake that made "patched but still exploitable" common in the Log4Shell response.
- **Cross-reference**: `jvm-security-hardening-qa-log4shell-spring4shell-java4shell.md` for how this compares with the other two, and `jvm-g1-heap-layout-tlabs-and-grooming.md` for why heap placement is predictable enough to exploit.

---
*File: `jvm-java4shell-incident-response-playbook.md`*
