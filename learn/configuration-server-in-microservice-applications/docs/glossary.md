# Glossary

Every term this course uses, one sentence each, alphabetised. `[S#]` resolves in
`SOURCES.md`.

- **`{application}`** — The first URL coordinate; on a Spring client it is
  `spring.application.name` and it selects the application's files [S3].
- **`{label}`** — The third coordinate, a backend version selector (branch, tag or commit
  for Git) [S2][S4].
- **`{profile}`** — The second coordinate, the active Spring profiles as a comma-separated
  list, where the last profile wins [S3].
- **`{cipher}`** — Prefix marking a property value the server decrypts before sending it to
  clients [S8].
- **Bootstrap context** — The legacy two-context startup path that loads remote configuration
  before the main application context [S2].
- **Config data import** — Spring Boot's `spring.config.import` mechanism, the default way a
  client binds to the Config Server [S2].
- **Composite repository** — A server configuration listing several backends whose results
  are merged in declaration order [S5].
- **ConfigMap** — A Kubernetes object holding non-confidential key-value configuration,
  limited to 1 MiB and consumable as env vars or files [S15].
- **Configuration server** — A service that returns configuration for a given application,
  profile and label over HTTP [S1].
- **`EnvironmentRepository`** — The server-side strategy that turns the three coordinates
  into property sources; Git is the default implementation [S3][S4].
- **Fail fast** — Client behaviour where startup aborts if configuration cannot be fetched
  [S2].
- **`/monitor`** — Server endpoint receiving Git webhooks and turning them into refresh
  events or HTTP refreshes [S9].
- **Property source** — One named block of key-value pairs inside a returned environment,
  ordered by precedence [S3].
- **Refresh scope** — A bean scope whose lazy proxies are re-created on the next use after a
  refresh [S12].
- **`RefreshRemoteApplicationEvent`** — The Spring Cloud Bus event a server broadcasts to
  targeted applications after a webhook [S9].
- **`refreshRate`** — Git fetch interval in seconds; `0` fetches every request and a negative
  value disables fetching [S4].
- **`spring.config.import`** — The client property that names the Config Server import,
  optionally prefixed with `optional:` [S2].
- **`TextEncryptorLocator`** — Server extension point for using a different encryption key per
  application and profile [S8].
- **Webhook secret** — The shared secret a provider signs `/monitor` requests with; with none
  configured, all webhook requests are rejected [S9].

## Focus points

- The vocabulary is small: three coordinates, one repository, one endpoint family [S3].
- "Refresh" means re-binding and proxy re-creation, not restarting the process [S12].
- A label is a version, a profile is a file set — do not swap them [S2].
- ConfigMap propagation differs by consumption method [S15].

## References

- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S5] Vault Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html
- [S8] Encryption and Decryption — https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html
- [S9] Push Notifications and Spring Cloud Bus — https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html
- [S12] Spring Cloud Context: Application Context Services — https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html
- [S15] ConfigMaps (Kubernetes) — https://kubernetes.io/docs/concepts/configuration/configmap/
