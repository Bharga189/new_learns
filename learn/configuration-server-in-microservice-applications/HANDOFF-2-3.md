# HAND-OFF: curriculum-architect → doc-producer

## What the path contains

Nine modules, numbered in dependency order:

1. What a config server is and where it fits — orientation, first server
2. The three coordinates — application/profile/label precedence
3. First server and first client import — fail-fast, retry, startup requests
4. Repository layout and multiple repositories — search paths, patterns, labels
5. Refresh without redeploy — refresh scope, `/actuator/refresh`, `/monitor`, Bus
6. Secrets and access control — `{cipher}`, `/encrypt`, per-app authorization
7. Failure modes, health and running it — health indicator, outages, multiple URIs
8. Backends beyond Git — JDBC, Vault, composite
9. Choosing and migrating a configuration model — ConfigMaps, train support, native images

## Diagram candidates

- **01 mental model** — the server as a read-only configuration CDN: client asks with three
  coordinates, server answers with ordered property sources. Emphasise the local working
  copy, because it is why an outage is not fatal.
- **02 request lifecycle** — startup: import → first request (`default`) → second request
  (active profiles) → merged `Environment` → refresh later. The two-request sequence is the
  most misread part of the client docs [S2].
- **03 concept map** — `EnvironmentRepository` with Git/JDBC/Vault/composite implementations,
  the three coordinates flowing in, `{cipher}` decryption on the way out.
- **04 decision tree** — which plane: config server vs ConfigMaps vs managed parameter
  store; then which backend.
- **05 failure modes** — lifecycle of a Git outage: lazy clone, cloneOnStart failure,
  serving from local copy, refresh behaviour while the remote is down [S4].

## The five hardest concepts to make visual

1. Two requests at startup (default profile first, then activated profiles).
2. Label vs profile: one selects a version, the other selects a file set.
3. Refresh scope's lazy proxy and what it means for "changed but not re-created".
4. Local working copy vs remote repository as two different availability domains.
5. Where decryption happens (server) versus where cipher text lives (repository).

## Ten facts most likely to be asked in an interview

1. Endpoint shape is `/{application}/{profile}/{label}` [S3].
2. Git is the default backend; `file:` is testing-only [S1][S4].
3. Client binding is `spring.config.import`; `optional:` decides fail-vs-degrade [S2].
4. Startup issues more than one config request [S2].
5. Refresh needs the endpoint exposed, and only refreshes what can be rebound [S12].
6. Constructor-bound properties and records cannot be refreshed [S12].
7. `/monitor` requires a provider webhook secret, else it rejects everything [S9].
8. Bus needs both server and client; HTTP notifier needs discovery [S9].
9. Any authenticated caller can read any application by default [S7].
10. `{cipher}` is decrypted server-side; failures become `invalid.<key>` [S8].
