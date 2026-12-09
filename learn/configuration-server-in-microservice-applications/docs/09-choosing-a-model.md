# Choosing and migrating a configuration model

This is the architect's page: when a config server earns its keep, when a platform-native
option is better, and what changes when you migrate between Spring Cloud trains [S15][S14].

## What you will be able to do

- Compare config server, ConfigMaps and managed parameter stores on properties that matter.
- State a startup failure policy and a refresh path for a concrete estate.
- Plan a train upgrade with the Boot-generation pairing and native-image constraints in mind.

> **Why this exists** — Running two configuration planes without a precedence rule is worse
> than either plane alone: every incident starts with "which one won?". The decision is about
> ownership and failure domains, not about features [S15][S12].

## Comparison

| Property | Config Server | Kubernetes ConfigMaps | Managed parameter store |
|---|---|---|---|
| Versioned/rollback | Git labels and history [S4] | Manifest history per object [S15] | Provider-dependent |
| Update propagation | Refresh endpoint / Bus [S12] | Volume: eventually; env vars: restart [S15] | SDK polling/agent |
| Size limit | Repository-bound | 1 MiB [S15] | Provider quota |
| Cross-cluster/runtime | Yes, HTTP [S1] | No, namespaced per cluster [S15] | Usually yes |
| Secrets | `{cipher}` or Vault [S8][S5] | Separate Secret objects | Provider secret store |
| Extra service | Yes | No | No, but SDK in every app |

## Version and support

Spring Cloud 2026.0.0 (Paddington) is based on Spring Boot 4.2.0 and ships Spring Cloud
Config 5.1.0 [S16]; OSS support runs to 2027-12-31 [S14]. Neighbouring trains: 2025.1
(Oakwood) targets Boot 4.0.x, and 2025.0 (Northfields, Boot 3.5.x) is out of OSS support
since 2026-06-30, with commercial support through 2032-06-30 [S18][S14]. The Config project page
still shows 5.0.6, so copied version numbers can disagree with the train [S11].

For native images, the client supports AOT transformations, but refresh scope does not;
`spring.cloud.refresh.enabled=false` is required [S2][S12].

## Worked example — a decision record you can defend

```text
Estate: 40 services, 3 runtimes (Java, Node, Python), 2 Kubernetes clusters, audit required.
Decision: Spring Cloud Config Server with Git backend, Vault for secrets.
Why: cross-cluster, multi-runtime single contract; Git review; per-app authorization needed.
Startup policy: Java clients use configserver: (no optional:) + retry; non-Spring clients
  fetch at boot with a hard failure and a cached last-known-good file.
Refresh path: Git webhook -> /monitor -> Bus (Kafka) -> /actuator/refresh on each instance.
Failure: Git down -> serve local copy; Bus down -> manual refresh runbook; server down ->
  clients fail startup (documented, accepted).
Owner: platform team.
```

Acceptance for the exercise: each line above is one sentence and names a mechanism, not a
preference.

## Trade-offs

| Decision | Choose config server when | Choose platform-native when |
|---|---|---|
| Runtime mix | More than one language/runtime [S11] | One runtime, one cluster [S15] |
| Change cadence | Frequent, reviewed changes with rollback need [S4] | Changes ship with deployments |
| Secrets | Vault already exists [S5] | Cluster secrets are sufficient |
| Team model | A platform team owns config | Each team owns its manifests (analysis) |

## Common mistakes

1. **Migrating without an inventory** of values still read from ConfigMaps, then arguing about
   precedence during an incident.
2. **Upgrading the train without checking the Boot pairing**; the compatibility table exists
   for a reason [S14].
3. **Assuming refresh works in a native image.** It does not; disable it explicitly [S2][S12].

## Focus points

- The configuration plane decision is about ownership and blast radius [S15].
- ConfigMap env-var consumption never updates without a pod restart [S15].
- Train upgrades are paired with Boot generations [S18], with published OSS end dates [S14].
- Refresh and native images are mutually exclusive [S12].

## References

- [S1] Spring Cloud Config Server — https://docs.spring.io/spring-cloud-config/reference/server.html
- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S5] Vault Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html
- [S8] Encryption and Decryption — https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html
- [S11] Spring Cloud Config project page — https://spring.io/projects/spring-cloud-config
- [S12] Spring Cloud Context: Application Context Services — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html
- [S14] Spring Cloud (endoflife.date) — https://endoflife.date/spring-cloud
- [S16] Spring Cloud 2026.0.0 release announcement — https://spring.io/blog/2026/11/20/spring-cloud-2026-0-0-has-been-released
- [S18] Spring Cloud project page (release train table) — https://spring.io/projects/spring-cloud
- [S15] ConfigMaps (Kubernetes) — https://kubernetes.io/docs/concepts/configuration/configmap/
