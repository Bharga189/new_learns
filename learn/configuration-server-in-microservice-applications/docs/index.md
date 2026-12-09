# Configuration server in microservice applications — course index

For senior engineers and architects. Nine modules over five levels, each with a runnable
example, a trade-off table and references. Version researched: Spring Cloud Config 5.1.0 /
Spring Cloud 2026.0.0 (Boot 4.2.0) [S16].

## Reading order

| # | Page | Level | Time | What it settles |
|---|---|---|---|---|
| 1 | [The role of a configuration server](01-config-server-role.md) | L0 Orientation | 1-2h | What it is, what it is not; first server |
| 2 | [The three coordinates](02-three-coordinates.md) | L1 Foundation | 2h | Application, profile, label and precedence |
| 3 | [Binding a client](03-client-import.md) | L1 Foundation | 2h | `spring.config.import`, fail-fast, retry |
| 4 | [Repository layout](04-repository-layout.md) | L1 Foundation | 2h | Search paths, patterns, multiple repositories |
| 5 | [Refresh without redeploy](05-refresh.md) | L2 Practitioner | 3h | Refresh scope, `/monitor`, Bus |
| 6 | [Secrets and access control](06-secrets-and-access.md) | L2 Practitioner | 2-3h | `{cipher}`, `/encrypt`, per-app authorization |
| 7 | [Failure modes and operations](07-operations.md) | L3 Advanced | 3h | Health, Git outages, multiple URIs |
| 8 | [Backends beyond Git](08-backends.md) | L3 Advanced | 3h | JDBC, Vault, composite |
| 9 | [Choosing a configuration model](09-choosing-a-model.md) | L4 Mastery | 3h | Config server vs ConfigMaps; train support |

Supporting material: [learning path](../LEARNING-PATH.md), [focus points](../FOCUS.md),
[interview bank](../INTERVIEW.md), [glossary](glossary.md), [sources](../SOURCES.md),
[brief](../BRIEF.md).

## How to use this course

1. Read a module, then run its worked example against a scratch server — the commands are
   the lesson, not decoration.
2. Before moving on, answer the module's "Check yourself" questions without looking.
3. Keep the trade-off tables for design reviews: they transfer to a new codebase unchanged
   (analysis).

## Focus points

- The three coordinates are the whole server contract; precedence is Spring Boot's own [S3].
- The import prefix decides whether configuration is on the startup critical path [S2].
- Refresh only covers what can be rebound — not records, not Hikari [S12].
- Any authenticated caller can read any application unless you add a policy [S7].

## References

- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S7] Security — https://docs.spring.io/spring-cloud-config/reference/server/security.html
- [S12] Spring Cloud Context: Application Context Services — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html
