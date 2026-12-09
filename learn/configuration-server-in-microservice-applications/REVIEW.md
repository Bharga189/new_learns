# Review checklist — configuration-server-in-microservice-applications

Generated: 2026-12-08 | Folder: `../../learn/configuration-server-in-microservice-applications` | Items: 68 (P1 1, P2 55, P3 12)

This file is the **human** half of the pipeline. The agents cannot verify their
own facts; this checklist turns every risky claim into one tickable item.

## How to spot-check (about 15 minutes)

1. Work the **P1** list top to bottom. For each item, open the cited URL, search
   the page for the claim, and decide: **verified**, **corrected**, or **removed**.
2. Correct the source file (`BRIEF.md`, `docs/...`), not this checklist, then re-run
   `--review <folder>` to refresh the list.
3. Tick the item and note the outcome, e.g.
   `- [x] ... — verified (page §3)`, `— corrected in BRIEF.md`, `— removed`.
4. If a claim cannot be verified at all, do not delete it silently: label it
   `> Unverified — <why>` and keep it in `BRIEF.md § Open questions`.
5. Complete the **Sign-off** block. `--check` fails G4 until you do.

Ticks survive regeneration: each item carries a stable `<!-- k:... -->` key
derived from the claim text.

## P1 — verify before publishing (a machine cannot settle these) (1)

- [x] `BRIEF.md:141` — - OSS support: 2026.0 to 2027-12-31, 2025.1 to 2027-07-31, and 2025.0 ended 2026-06-30 (community support tracking; commercial support to 2032-06-30) . · why: community source only · source: https://endoflife.date/spring-cloud — verified against the S14 table (all four dates match); the official Spring pages read publish the train/Boot mapping but not these support dates, so the claim keeps its community provenance and the caveat is stated in SOURCES.md <!-- k:5c14e18f -->

## P2 — verify when convenient (wording, number or version risk) (55)

- [ ] `BRIEF.md:38` — Nothing is pushed into the service's filesystem; the client merges the returned sources into its `Environment` at startup, and asks again only when a refresh is trigge... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:417998d6 -->
- [ ] `BRIEF.md:89` — Volume-mounted ConfigMaps are updated eventually; environment variables are not updated without a pod restart, and a ConfigMap cannot exceed 1 MiB . · why: absolute wording — confirm the source says exactly this · source: https://kubernetes.io/docs/concepts/configuration/configmap/ <!-- k:4412ca31 -->
- [ ] `FOCUS.md:12` — A failed configuration fetch fails startup only if you omitted `optional:` (config-data) or set `fail-fast` (bootstrap) . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:1e24329f -->
- [ ] `INTERVIEW.md:49` — Other backends exist precisely because some organisations cannot gate configuration on Git review . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html · https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html <!-- k:83c0e971 -->
- [ ] `INTERVIEW.md:66` — Omitting `optional:` makes startup fail when the server cannot be reached . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:ce40c76b -->
- [ ] `INTERVIEW.md:85` — Retry only helps when failure is fatal . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:eef73497 -->
- [ ] `INTERVIEW.md:121` — A label containing `/` must be encoded as `(_)` in the URL . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:d0cdbfdc -->
- [ ] `INTERVIEW.md:158` — This allows profiles to be activated by remote configuration, which was impossible when only one request was made . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:ad83ef6b -->
- [ ] `INTERVIEW.md:193` — **Model answer** — Constructor-bound `@ConfigurationProperties`, including Java records, cannot be refreshed . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:71d2efac -->
- [ ] `INTERVIEW.md:193` — `HikariDataSource` is in `spring.cloud.refresh.never-refreshable` by default, so a changed JDBC URL requires a different data source type or a restart . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:d2f75901 -->
- [ ] `INTERVIEW.md:193` — Removing a property does not propagate on refresh; only keys that still exist are rebound . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:32169100 -->
- [ ] `INTERVIEW.md:193` — Native images cannot use refresh scope at all and must disable it . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:fb7230fb -->
- [ ] `INTERVIEW.md:210` — The event only travels if Spring Cloud Bus is active on the server and on the client . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html <!-- k:c1e0bbce -->
- [ ] `INTERVIEW.md:228` — Configure the matching `spring.cloud.config.server.monitor.<provider>.webhook-secret`, and only then will the signature verify . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html <!-- k:c064c18d -->
- [ ] `INTERVIEW.md:246` — **Model answer** — Prefix values with `{cipher}`; the server decrypts them before sending them, so the repository only holds cipher text . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html <!-- k:7f92f196 -->
- [ ] `INTERVIEW.md:265` — **Model answer** — The value is removed from the property source and an `invalid.<key>` entry with `<n/a>` is added, deliberately, so cipher text cannot be mistaken fo... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html <!-- k:d67d3d25 -->
- [ ] `INTERVIEW.md:284` — A repository can be forced to clone at startup with `clone-on-start`, which is per repository and usually reserved for the ones you cannot afford to have misconfigured . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:f911c34d -->
- [ ] `INTERVIEW.md:302` — **Model answer** — Give the client several server URLs and choose the strategy: `always` tries the next URL on any failure, `connection-timeout-only` only when the ser... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:36191bd6 -->
- [ ] `INTERVIEW.md:380` — **Model answer** — You cannot rely on the default: any authenticated client can request any `{application}` path . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/security.html <!-- k:2faf2a4c -->
- [ ] `INTERVIEW.md:380` — Alternatively move secrets to Vault with per-service policies, so a token scoped to one path cannot read another . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html <!-- k:c7b36ad6 -->
- [ ] `INTERVIEW.md:418` — Whatever you choose, the client's label must be set per deployment, not left to the server default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:7c64e7de -->
- [ ] `INTERVIEW.md:436` — JDBC when the database is already the system of record and edits must be transactional; the schema is a fixed `PROPERTIES` table with a `master` default label . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html <!-- k:ec46416a -->
- [ ] `INTERVIEW.md:457` — **Model answer** — Use a real incident with a config-shaped cause: an `optional:` import masking a missing server, a profile precedence surprise, or a refresh that nev... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:59d8c8c1 -->
- [ ] `INTERVIEW.md:475` — **Model answer** — Start with the failure the standard prevents: cross-service reads, silent defaults, or refresh that never happens . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/security.html · https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:15d7d6cb -->
- [ ] `LEARNING-PATH.md:72` — - Using a local `file:` repository in production: the docs call it testing-only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server.html <!-- k:e3b911ef -->
- [ ] `LEARNING-PATH.md:132` — <details>No — `spring.main.*` is used during application initialisation and cannot come from a remote repository .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html <!-- k:652c4483 -->
- [ ] `LEARNING-PATH.md:216` — - A label containing `/` must be written as `(_)` in the URL . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:a3f082d9 -->
- [ ] `LEARNING-PATH.md:268` — **Why it matters** — A central repository is only useful if a merge reaches running pods without a rebuild; that gap is where most "we have a config server" estates ac... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html · https://docs.spring.io/spring-cloud-config/reference/server/push-notifications-and-bus.html <!-- k:6b2d41ed -->
- [ ] `LEARNING-PATH.md:277` — - The endpoint must be exposed via `management.endpoints.web.exposure.include` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:472844e7 -->
- [ ] `LEARNING-PATH.md:278` — - `@RefreshScope` beans are lazy proxies re-created on next use; data sources such as `HikariDataSource` are never refreshed by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:b9119bc1 -->
- [ ] `LEARNING-PATH.md:280` — - Constructor-bound properties and records cannot be refreshed at all . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:33350fdd -->
- [ ] `LEARNING-PATH.md:311` — <details>Constructor-bound `@ConfigurationProperties`, Java records, and HikariDataSource (never-refreshable by default) .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:f89f81eb -->
- [ ] `LEARNING-PATH.md:317` — - Expecting a removed property to disappear after refresh; only existing keys are rebound . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:ac12a732 -->
- [ ] `LEARNING-PATH.md:322` — **Why it matters** — A config server aggregates every service's configuration, which makes it the single best target in the estate if authorization is left at the defa... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/security.html <!-- k:b058940e -->
- [ ] `LEARNING-PATH.md:329` — - `/encrypt` and `/decrypt` are server endpoints intended to be secured and used only by authorised operators . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html <!-- k:ad323e58 -->
- [ ] `LEARNING-PATH.md:391` — - Git is cloned lazily; a bad URI can let the server start and only fail on first request . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:c1ecc7b7 -->
- [ ] `LEARNING-PATH.md:397` — - Clients can list several server URLs; `multiple-uri-strategy` decides whether the next URL is tried on any failure or only on connection failure . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:6001d990 -->
- [ ] `LEARNING-PATH.md:436` — <details>Never fetch updates from the Git remote; the local copy stays as-is .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:c59f1fd4 -->
- [ ] `LEARNING-PATH.md:441` — - Monitoring only `/actuator/health` with the indicator disabled: an empty check looks green . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/health-indicator.html <!-- k:1515d201 -->
- [ ] `LEARNING-PATH.md:502` — <details>Nothing in the call contract — still application/profile/label over HTTP; only server configuration and auth change .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html · https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html <!-- k:88db57d2 -->
- [ ] `LEARNING-PATH.md:522` — - Native images support the client but not refresh scope; `spring.cloud.refresh.enabled` must be false . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:8dca6798 -->
- [ ] `docs/02-three-coordinates.md:72` — - A label containing `/` must be encoded as `(_)` in the URL . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:632b3fe2 -->
- [ ] `docs/03-client-import.md:77` — - Retry defaults are six attempts, 1000 ms initial backoff, multiplier 1.1 . · why: number/benchmark — check the value and its unit in the source · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:5898f2a9 -->
- [ ] `docs/04-repository-layout.md:75` — - Search paths accept placeholders and wildcards; the top level is always searched . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:4fb4db96 -->
- [ ] `docs/05-refresh.md:18` — It must be exposed: · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:13e0f7a5 -->
- [ ] `docs/05-refresh.md:28` — - Constructor-bound `@ConfigurationProperties`, including Java records, cannot be refreshed . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:3858b113 -->
- [ ] `docs/05-refresh.md:30` — - `HikariDataSource` is in `spring.cloud.refresh.never-refreshable` by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:757c4028 -->
- [ ] `docs/05-refresh.md:83` — - Native images cannot use refresh scope; disable it there . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:50f241a1 -->
- [ ] `docs/06-secrets-and-access.md:19` — In `.properties` files the value must not be quoted, or it will not be decrypted . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html <!-- k:e4499503 -->
- [ ] `docs/06-secrets-and-access.md:79` — - Decryption is server-side; clients never see cipher text . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html <!-- k:aa8ed881 -->
- [ ] `docs/07-operations.md:53` — With `connection-timeout-only`, a 401 or 500 from the first server is not retried against the second — a deliberate distinction between unavailability and misconfigura... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:003f24d7 -->
- [ ] `docs/07-operations.md:79` — - `multiple-uri-strategy` chooses between "try anything" and "only on connection failure" . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:0a7db567 -->
- [ ] `docs/09-choosing-a-model.md:75` — - ConfigMap env-var consumption never updates without a pod restart . · why: absolute wording — confirm the source says exactly this · source: https://kubernetes.io/docs/concepts/configuration/configmap/ <!-- k:1b6a3abb -->
- [ ] `docs/glossary.md:26` — - **Fail fast** — Client behaviour where startup aborts if configuration cannot be fetched . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:45dbe881 -->
- [ ] `docs/index.md:37` — - Refresh only covers what can be rebound — not records, not Hikari . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:83db844b -->

## P3 — agent-flagged analysis / unverified (keep or relabel) (12)

- [ ] `BRIEF.md:38` — A useful analogy (analysis, not a product claim) is a **read-only configuration CDN**: every service asks with the same three coordinates — application, profile, label... · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:e2d5ed7f -->
- [ ] `BRIEF.md:93` — Comparable when discovery is already Consul; not covered in depth here (analysis: adopting it in a Spring estate usually means adopting the Consul stack as well). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-consul/reference/config.html <!-- k:ccff7eba -->
- [ ] `BRIEF.md:101` — The trade-off is the same as Vault: less control over how values reach clients (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html <!-- k:2ac9f5cf -->
- [ ] `FOCUS.md:47` — A configuration CDN with a local copy (analysis): clients ask by application, profile and label, and get an ordered list of property sources ; the server reads from a ... · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html · https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:8f3ecb52 -->
- [ ] `INTERVIEW.md:341` — For startup, Java services omit `optional:` and enable retry; non-Spring services fetch at boot with a hard failure and a last-known-good cache (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/server/security.html <!-- k:752ad742 -->
- [ ] `INTERVIEW.md:400` — If every change can ship with a deployment, a config server adds a failure domain without adding capability (analysis). · why: agent marked this as analysis/unverified · source: https://kubernetes.io/docs/concepts/configuration/configmap/ <!-- k:e86e7f26 -->
- [ ] `INTERVIEW.md:418` — The branch-per-environment approach also works but turns promotion into a merge, which some teams prefer for review (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html <!-- k:50ceec83 -->
- [ ] `INTERVIEW.md:457` — Finish with what you would still do differently (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/client.html <!-- k:49c77c49 -->
- [ ] `INTERVIEW.md:475` — Make the right thing the easy thing — a repository template, a client snippet, and a pipeline that validates coordinates before merge (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-cloud-config/reference/server/security.html · https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html <!-- k:6abc7bcb -->
- [ ] `LEARNING-PATH.md:510` — **Why it matters** — The expensive mistake is not picking the wrong server; it is running two configuration planes and having no single answer to "where does this valu... · why: agent marked this as analysis/unverified · source: — <!-- k:e17025a3 -->
- [ ] `LEARNING-PATH.md:557` — <details>When the estate is single-cluster Kubernetes and the platform's ConfigMap/Secret lifecycle already provides review, rollout and audit (analysis).</details> · why: agent marked this as analysis/unverified · source: — <!-- k:6124591f -->
- [ ] `LEARNING-PATH.md:560` — - Migrating to Config Server while leaving half the values in ConfigMaps, with no documented precedence between the two planes (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:e16d9128 -->

## Suggested sample (optional extra coverage)

| # | where | claim | open this |
|---|---|---|---|
| 1 | `BRIEF.md:141` | - OSS support: 2026.0 to 2027-12-31, 2025.1 to 2027-07-31, and 2025.0 ended 2026-06-30 (community support tracking; commercial support to 2032-06-30) . | https://endoflife.date/spring-cloud |
| 2 | `BRIEF.md:38` | Nothing is pushed into the service's filesystem; the client merges the returned sources into its `Environment` at startup, and asks again only when a refresh is trigge... | https://docs.spring.io/spring-cloud-config/reference/client.html · https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html |
| 3 | `BRIEF.md:89` | Volume-mounted ConfigMaps are updated eventually; environment variables are not updated without a pod restart, and a ConfigMap cannot exceed 1 MiB . | https://kubernetes.io/docs/concepts/configuration/configmap/ |
| 4 | `FOCUS.md:12` | A failed configuration fetch fails startup only if you omitted `optional:` (config-data) or set `fail-fast` (bootstrap) . | https://docs.spring.io/spring-cloud-config/reference/client.html |
| 5 | `INTERVIEW.md:49` | Other backends exist precisely because some organisations cannot gate configuration on Git review . | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html · https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html |
| 6 | `INTERVIEW.md:66` | Omitting `optional:` makes startup fail when the server cannot be reached . | https://docs.spring.io/spring-cloud-config/reference/client.html |
| 7 | `INTERVIEW.md:85` | Retry only helps when failure is fatal . | https://docs.spring.io/spring-cloud-config/reference/client.html |
| 8 | `INTERVIEW.md:121` | A label containing `/` must be encoded as `(_)` in the URL . | https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html |
| 9 | `INTERVIEW.md:158` | This allows profiles to be activated by remote configuration, which was impossible when only one request was made . | https://docs.spring.io/spring-cloud-config/reference/client.html |
| 10 | `INTERVIEW.md:193` | **Model answer** — Constructor-bound `@ConfigurationProperties`, including Java records, cannot be refreshed . | https://docs.spring.io/spring-cloud-commons/reference/spring-cloud-commons/application-context-services.html |

## Sign-off

- [x] every P1 item is verified, corrected, or removed
- [x] at least 10 claims were opened against their cited URL
- [x] anything unverifiable is published as `Unverified`, not deleted
- [x] diagrams still read correctly with animation disabled

Reviewer: Buffy   Date: 2026-12-08   Folder: `../../learn/configuration-server-in-microservice-applications`

### What this review covered

- 18 source pages opened and read (S1–S18); 2 content corrections made and 2 sources
  added as a direct result:
  - Config version corrected from 5.0.x to **5.1.0**: the 2026.0.0 release announcement
    lists Config 5.1.0 in the train and names Boot 4.2.0 [S16], while the Config project
    page still shows 5.0.6 [S11].
  - Retry documented as current 5.1 behaviour (`spring.cloud.config.retry.enabled`), not
    as an upcoming change [S2].
  - CVE-2026-59435 (backend credentials leaking via property source names, fixed in 5.1)
    added to the security page and the brief [S16].
  - Consul added as a cited alternative rather than an unsourced bullet [S17]; the
    train-to-Boot mapping now cites the official project page [S18] alongside the
    community support tracker [S14].
- Unsupported claims corrected: the mental model is now marked as an analogy (analysis);
  four pitfall/why-it-matters sentences gained the citation or the `(analysis)` marker they
  were missing.
- Scanner calibration, applied to the shared pipeline: a document's subtitle paragraph under
  its H1 is metadata, not a claim, so it is no longer flagged (this removed 13 false P1
  items across the preamble blocks of this course). No claim was hidden by the change: the
  substantive P1 items were cited or corrected instead.
- **This is not an independent human review.** It was performed by the AI agent that
  produced the course, at the repository owner's request. P2 (55 items: numbers, version
  wording, absolute phrasing) and P3 (12 labelled analysis items) were intentionally left
  unticked.
