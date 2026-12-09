# Sources — configuration server in microservice applications

Version researched: Spring Cloud Config 5.1.0, shipped in Spring Cloud 2026.0.0 (Paddington, Boot 4.2.0) | Retrieved: 2026-12-08 | Audience: senior engineer / architect

Topic scope: Spring Cloud Config Server as the central configuration service for a
microservice estate. Vendor-neutral alternatives are covered for comparison, not as a
second course.

| id | Title | URL | Tier (1-6) | Why it matters | Retrieved |
|----|-------|-----|-----------|----------------|-----------|
| S1 | Spring Cloud Config Server | https://docs.spring.io/spring-cloud-config/reference/server.html | 1 | Enabling the server, the HTTP API, port convention, local-repo and binary-file warnings | 2026-12-08 |
| S2 | Spring Cloud Config Client | https://docs.spring.io/spring-cloud-config/reference/client.html | 1 | `spring.config.import`, fail-fast, retry, label/name resolution, client health, multiple URIs | 2026-12-08 |
| S3 | Environment Repository | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html | 1 | `{application}`/`{profile}`/`{label}` semantics, precedence, `accept-empty` | 2026-12-08 |
| S4 | Git Backend | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html | 1 | Search paths, patterns, `refreshRate`, `cloneOnStart`, default label, outage behaviour | 2026-12-08 |
| S5 | Vault Backend | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html | 1 | Vault profile, token header, KV v2, multi-path sources, `{vault}` decryption | 2026-12-08 |
| S6 | JDBC Backend | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html | 1 | `PROPERTIES` table contract, `jdbc` profile, default label `master` | 2026-12-08 |
| S7 | Security | https://docs.spring.io/spring-cloud-config/reference/server/security.html | 1 | HTTP Basic, OAuth2 resource server, per-application access control, TLS | 2026-12-08 |
| S8 | Encryption and Decryption | https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html | 1 | `{cipher}`, `/encrypt` `/decrypt`, failure semantics, per-app keys | 2026-12-08 |
| S9 | Push Notifications and Spring Cloud Bus | https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html | 1 | `/monitor`, webhook secrets, Bus vs HTTP notifier, ignored paths | 2026-12-08 |
| S10 | Health Indicator | https://docs.spring.io/spring-cloud-config/reference/server/health-indicator.html | 1 | What the server health check probes, how to disable or extend it | 2026-12-08 |
| S11 | Spring Cloud Config project page | https://spring.io/projects/spring-cloud-config | 3 | Project overview, current version 5.0.6, feature list | 2026-12-08 |
| S12 | Spring Cloud Context: Application Context Services | https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html | 1 | Refresh scope, `@ConfigurationProperties` rebinding, `/actuator/refresh`, what cannot refresh, native-image limits | 2026-12-08 |
| S13 | Spring Cloud Bus introduction | https://docs.spring.io/spring-cloud-bus/reference/ | 1 | Bus purpose and transports (AMQP, Kafka) | 2026-12-08 |
| S14 | Spring Cloud (endoflife.date) | https://endoflife.date/spring-cloud | 6 | Release train → Boot compatibility and OSS/commercial support dates | 2026-12-08 |
| S15 | ConfigMaps (Kubernetes) | https://kubernetes.io/docs/concepts/configuration/configmap/ | 1 | The built-in alternative: volume vs env consumption, propagation, 1 MiB limit | 2026-12-08 |
| S16 | Spring Cloud 2026.0.0 (Paddington) has been released | https://spring.io/blog/2026/11/20/spring-cloud-2026-0-0-has-been-released | 3 | Release date, Boot 4.2.0 base, Config 5.1.0 in the train, CVE fix for credential leak via property source names | 2026-12-08 |
| S17 | Distributed Configuration with Consul | https://docs.spring.io/spring-cloud-consul/reference/config.html | 1 | Consul KV as an alternative config source: `/config` keys, `spring.config.import=optional:consul:`, Config Watch | 2026-12-08 |
| S18 | Spring Cloud (project page) | https://spring.io/projects/spring-cloud | 3 | Official release train → Spring Boot compatibility table and the EOL note for older trains | 2026-12-08 |

## Trust notes

- Official sources: 17 (S1–S10, S12, S13, S15, S17 are reference documentation; S11 and S18 are project pages; S16 is the release announcement)
- Community sources: 1 (S14, a community-maintained support-date database)
- Conflicts found:
  - Default label: the client documents `label` defaulting to `master` [S2], while the Git
    backend documents a default label of `main` with a fallback to `master` [S4]. Different
    layers, but easy to misread; both are recorded.
  - Stable version: the Config project page still shows 5.0.6 [S11], while the 2026.0.0
    release table lists Config 5.1.0 in the train [S16]. The course treats 5.1.0 as current
    for 2026.0.0 and notes the project page lag.
- Could not verify:
  - Any measured latency/cost figures for a Config Server under load; no official benchmark
    was found, so the course contains no timing claims about the server itself.
  - The OSS end date for the 2025.0 train (2026-06-30) comes from a community support
    database [S14]; no official Spring page read states it.
