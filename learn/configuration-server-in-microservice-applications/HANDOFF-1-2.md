# HAND-OFF: researcher → curriculum-architect

## Done

- Researched Spring Cloud Config Server against 15 sources, 12 of them tier 1–3 official
  documentation; see `SOURCES.md`.
- Wrote a cited brief covering the server API, all three main backends, the client contract,
  refresh, security and alternatives; every Core concepts row and How it works step carries
  a `[S#]`.
- Recorded the researched version (5.0.x / train 2026.0.0) and retrieval date (2026-12-08)
  at the top of both files.
- Listed three conflicts and three unverifiable items instead of smoothing them over.

## Use these facts as the spine of the path

- Three coordinates: `{application}`, `{profile}`, `{label}`; precedence rules are Spring
  Boot's own [S3].
- Git is the default backend; lazy clone, local working copy keeps serving during an
  outage, `refreshRate` controls fetch cadence [S4].
- Client binding is `spring.config.import`, and `optional:` decides whether startup fails
  [S2].
- Refresh is client-side: `/actuator/refresh` rebinds `@ConfigurationProperties` and
  recreates `@RefreshScope` beans [S12].
- Fan-out is webhook → `/monitor` → Bus event, or direct HTTP refresh without Bus [S9].

## Design around these gaps

- No server-side performance figures exist in the sources; do not invent benchmarks. Where
  the path needs a number, mark it illustrative.
- The 5.1 retry change is described as upcoming; teach 5.0.x behaviour and note the change.
- Per-application authorization is *not* provided by default [S7]; make that a security
  module theme rather than a footnote.

## Suggested shape (not binding)

Orientation: what problem a config server solves. Foundation: the three coordinates, the
client import, Git repository layout. Practitioner: refresh and webhooks, encryption,
security. Advanced: Vault/JDBC/composite backends, failure modes, operations. Mastery:
choose between config server, ConfigMaps, and a service mesh/platform config model.
