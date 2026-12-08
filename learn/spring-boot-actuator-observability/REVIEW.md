# Review checklist — spring-boot-actuator-observability

Generated: 2026-12-08 | Folder: `../../learn/spring-boot-actuator-observability` | Items: 156 (P1 73, P2 57, P3 26)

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

## P1 — verify before publishing (a machine cannot settle these) (73)

- [ ] `BRIEF.md:37` — Think of the application as a building with one wiring closet (Observation), a set of meters on the wall (Micrometer registries), a ship-to address (exporter/OTLP or P... · why: paragraph has no citation · source: — <!-- k:03460352 -->
- [ ] `BRIEF.md:47` — Limits of the analogy: the building's meters keep working when the lobby is closed. · why: paragraph has no citation · source: — <!-- k:96902a5c -->
- [ ] `BRIEF.md:93` — - **OTel community starter**: instruments some technologies itself; stable as a project but pulls alpha-suffixed dependencies, and on Spring Boot 3.5+ it needs the OTe... · why: community source only · source: https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration <!-- k:5075e7a8 -->
- [ ] `BRIEF.md:133` — - 3.5.x is out of OSS support while commercial support continues; treating it as "current" is a support risk  (community-maintained dates — verify before relying on th... · why: community source only · source: https://endoflife.date/spring-boot <!-- k:80a28667 -->
- [ ] `BRIEF.md:144` — - Property renames, not class renames, are the migration hazard between 3.5 and 4.x (analysis, verifiable against S13 and S4). · why: paragraph has no citation · source: — <!-- k:31ccb135 -->
- [ ] `FOCUS.md:43` — Its limits: this model says nothing about *what* to measure. · why: paragraph has no citation · source: — <!-- k:d1513db3 -->
- [ ] `INTERVIEW.md:3` — Answers name the trade-off, not just the mechanism. · why: paragraph has no citation · source: — <!-- k:0d04a5f9 -->
- [ ] `INTERVIEW.md:199` — The OTel community starter is stable but pulls alpha-suffixed dependencies and needs the OTel BOM on Spring Boot 3.5+ . · why: community source only · source: https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration <!-- k:0c2744ce -->
- [ ] `INTERVIEW.md:260` — **What the interviewer is testing** — whether you close loops. · why: paragraph has no citation · source: — <!-- k:5397b86a -->
- [ ] `INTERVIEW.md:260` — **Model answer** — Structure: the symptom as seen by users, the question you could not answer, the smallest instrumentation that would have answered it, and what you c... · why: paragraph has no citation · source: — <!-- k:5703cb95 -->
- [ ] `INTERVIEW.md:260` — **Follow-up** — How did you prove the fix worked later? · why: paragraph has no citation · source: — <!-- k:6f092a88 -->
- [ ] `INTERVIEW.md:260` — **Red flags** — "We added more logging" with no verification. · why: paragraph has no citation · source: — <!-- k:0537e769 -->
- [ ] `INTERVIEW.md:260` — **Rubric** — Weak: narrative only. · why: paragraph has no citation · source: — <!-- k:3b4d0432 -->
- [ ] `INTERVIEW.md:260` — Solid: names the missing signal. · why: paragraph has no citation · source: — <!-- k:fc280d59 -->
- [ ] `INTERVIEW.md:260` — Strong: adds proof and a follow-up check. · why: paragraph has no citation · source: — <!-- k:baa070c7 -->
- [ ] `LEARNING-PATH.md:4` — path spends its time on decisions, failure modes and migration, not on "what is a bean". · why: paragraph has no citation · source: — <!-- k:7c6db9cf -->
- [ ] `LEARNING-PATH.md:44` — **Build** — Run one app with the actuator starter; record which endpoints are reachable and which return 404. · why: paragraph has no citation · source: — <!-- k:20068836 -->
- [ ] `LEARNING-PATH.md:44` — Acceptance: you can name the property that changed the answer. · why: paragraph has no citation · source: — <!-- k:86cb34a5 -->
- [ ] `LEARNING-PATH.md:47` — Which of Actuator/Micrometer/OTLP decides where data lands? · why: paragraph has no citation · source: — <!-- k:bfe2e7a0 -->
- [ ] `LEARNING-PATH.md:96` — **Build** — Given a public service, write the smallest property set that exposes probes and metrics only, and justify each line. · why: paragraph has no citation · source: — <!-- k:6ce5db00 -->
- [ ] `LEARNING-PATH.md:96` — Acceptance: `env`, `beans`, `configprops` return 404. · why: paragraph has no citation · source: — <!-- k:f1eb76eb -->
- [ ] `LEARNING-PATH.md:202` — **Build** — Add one business meter with two low-cardinality tags, then prove its label set with `/actuator/metrics/{name}`. · why: paragraph has no citation · source: — <!-- k:4ca38186 -->
- [ ] `LEARNING-PATH.md:202` — Acceptance: no tag value comes from user input. · why: paragraph has no citation · source: — <!-- k:5f7a161c -->
- [ ] `LEARNING-PATH.md:262` — **Build** — Instrument one use case, then verify it appears as a metric **and** as a span in the same request. · why: paragraph has no citation · source: — <!-- k:cd2dfb4e -->
- [ ] `LEARNING-PATH.md:262` — Acceptance: same name in `/actuator/metrics` and in the trace. · why: paragraph has no citation · source: — <!-- k:84e34345 -->
- [ ] `LEARNING-PATH.md:315` — **Build** — Make a two-service call and show one trace spanning both, then break it deliberately by using `new RestClient()` and confirm propagation stops. · why: paragraph has no citation · source: — <!-- k:06de6aa6 -->
- [ ] `LEARNING-PATH.md:315` — Acceptance: you can explain the difference from the trace. · why: paragraph has no citation · source: — <!-- k:c7ce3cd2 -->
- [ ] `LEARNING-PATH.md:369` — **Build** — Lock the surface down, then prove `/actuator/health` still answers without a token while `/actuator/metrics` does not. · why: paragraph has no citation · source: — <!-- k:56a3726b -->
- [ ] `LEARNING-PATH.md:369` — Acceptance: both curls in one script. · why: paragraph has no citation · source: — <!-- k:6a6f62fb -->
- [ ] `LEARNING-PATH.md:393` — - 3.5.x is out of OSS support per community tracking; commercial support continues . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:8d9059a7 -->
- [ ] `LEARNING-PATH.md:393` — **Real-time example** — the full local stack, then one command per signal: · why: community source only · source: https://endoflife.date/spring-boot <!-- k:233534c4 -->
- [ ] `LEARNING-PATH.md:420` — **Build** — Write a migration note for a 3.5 service: which properties change, which dependencies swap, and what the rollback is. · why: paragraph has no citation · source: — <!-- k:aa3100f8 -->
- [ ] `LEARNING-PATH.md:420` — Acceptance: another engineer can execute it. · why: paragraph has no citation · source: — <!-- k:c64e2e19 -->
- [ ] `LEARNING-PATH.md:430` — Treating community support dates as authoritative without checking spring.io . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:27a6bf22 -->
- [ ] `LEARNING-PATH.md:487` — - Default cardinality of the `uri` tag on `http.server.requests` is not documented in the pages read (see `SOURCES.md` § Could not verify). · why: paragraph has no citation · source: — <!-- k:b2132ddf -->
- [ ] `LEARNING-PATH.md:487` — Verify against Micrometer conventions before designing per-path dashboards. · why: paragraph has no citation · source: — <!-- k:3a25bcd8 -->
- [ ] `docs/01-three-signals.md:7` — - Separate the three decisions: what to instrument, where meters live, and where data lands. · why: paragraph has no citation · source: — <!-- k:309ac2bd -->
- [ ] `docs/01-three-signals.md:8` — - Explain why one observation produces both a metric and a trace. · why: paragraph has no citation · source: — <!-- k:08f5df38 -->
- [ ] `docs/01-three-signals.md:9` — - Predict what a fresh Spring Boot app emits and exports before looking. · why: paragraph has no citation · source: — <!-- k:42f9c3db -->
- [ ] `docs/01-three-signals.md:63` — - The three layers are independent: instrumentation (Micrometer/Observation), registry, export. · why: paragraph has no citation · source: — <!-- k:03b0fbaa -->
- [ ] `docs/02-actuator-surface.md:7` — - Distinguish **exposure** (reachable) from **access** (permitted operations). · why: paragraph has no citation · source: — <!-- k:edf7663b -->
- [ ] `docs/02-actuator-surface.md:8` — - Design an opt-in endpoint policy instead of an opt-out one. · why: paragraph has no citation · source: — <!-- k:176d554b -->
- [ ] `docs/02-actuator-surface.md:9` — - Decide when a separate management port helps and when it lies to your probes. · why: paragraph has no citation · source: — <!-- k:b021655c -->
- [ ] `docs/02-actuator-surface.md:71` — Exposing `*` and relying on the firewall. · why: paragraph has no citation · source: — <!-- k:de22d1cd -->
- [ ] `docs/03-health-and-probes.md:7` — - Wire liveness and readiness to different questions, and justify both. · why: paragraph has no citation · source: — <!-- k:682acfda -->
- [ ] `docs/03-health-and-probes.md:8` — - Predict the HTTP status a given health state produces. · why: paragraph has no citation · source: — <!-- k:362e946d -->
- [ ] `docs/03-health-and-probes.md:9` — - Explain what happens to both probes during startup and graceful shutdown. · why: paragraph has no citation · source: — <!-- k:0ce75ebd -->
- [ ] `docs/04-metrics.md:7` — - Choose between pull (Prometheus) and push (OTLP) without changing instrumentation. · why: paragraph has no citation · source: — <!-- k:c4219a3c -->
- [ ] `docs/04-metrics.md:8` — - Add common tags and filters that apply to every meter. · why: paragraph has no citation · source: — <!-- k:e869e29b -->
- [ ] `docs/04-metrics.md:9` — - Publish aggregable histograms instead of per-instance percentiles. · why: paragraph has no citation · source: — <!-- k:17790296 -->
- [ ] `docs/05-observation.md:7` — - Instrument a business operation once and get both a metric and a span. · why: paragraph has no citation · source: — <!-- k:39db7c65 -->
- [ ] `docs/05-observation.md:8` — - Keep metric tags low-cardinality by design, using the API's own split. · why: paragraph has no citation · source: — <!-- k:4048bc42 -->
- [ ] `docs/05-observation.md:9` — - Decide between manual observations, annotations and auto-configuration for a given path. · why: paragraph has no citation · source: — <!-- k:2b8b05b7 -->
- [ ] `docs/06-tracing.md:7` — - Set a sampling policy and explain the default sampler's parent-based behaviour. · why: paragraph has no citation · source: — <!-- k:2e456f31 -->
- [ ] `docs/06-tracing.md:8` — - Keep trace context across threads and service boundaries. · why: paragraph has no citation · source: — <!-- k:cfa07db1 -->
- [ ] `docs/06-tracing.md:9` — - Diagnose "the trace stops here" in three steps. · why: paragraph has no citation · source: — <!-- k:18e92171 -->
- [ ] `docs/06-tracing.md:102` — -  OpenTelemetry Spring Boot starter — https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration · why: community source only · source: https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration <!-- k:f943af88 -->
- [ ] `docs/07-security-and-operations.md:7` — - Lock the actuator surface down while keeping probes anonymous. · why: paragraph has no citation · source: — <!-- k:81e8c573 -->
- [ ] `docs/07-security-and-operations.md:8` — - Explain why a POST to `loggers` returns 403 under default security. · why: paragraph has no citation · source: — <!-- k:bdf69150 -->
- [ ] `docs/07-security-and-operations.md:9` — - Run a 3am level change through `loggers` deliberately, and undo it. · why: paragraph has no citation · source: — <!-- k:565822f5 -->
- [ ] `docs/07-security-and-operations.md:80` — Treating a 404 as proof of security. · why: paragraph has no citation · source: — <!-- k:afa1f51f -->
- [ ] `docs/08-architecture.md:7` — - Choose between direct export, a collector, and a zero-code agent with stated trade-offs. · why: paragraph has no citation · source: — <!-- k:6c353385 -->
- [ ] `docs/08-architecture.md:8` — - Produce a 3.5 → 4.x migration diff for properties and dependencies. · why: paragraph has no citation · source: — <!-- k:e5948f39 -->
- [ ] `docs/08-architecture.md:9` — - State a sampling and export policy you can defend on cost and support grounds. · why: paragraph has no citation · source: — <!-- k:16136d11 -->
- [ ] `docs/08-architecture.md:81` — Planning a 3.5 estate as if it were current: community tracking shows 3.5 out of OSS support while commercial support continues — verify against spring.io before commi... · why: community source only · source: https://endoflife.date/spring-boot <!-- k:67b2dc4a -->
- [ ] `docs/08-architecture.md:89` — - Treat support windows as a decision input, and verify community dates . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:2ccf3fbe -->
- [ ] `docs/08-architecture.md:95` — -  Spring Boot support timeline — https://endoflife.date/spring-boot · why: community source only · source: https://endoflife.date/spring-boot <!-- k:7b6e188e -->
- [ ] `docs/08-architecture.md:97` — -  OpenTelemetry Spring Boot starter — https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration · why: community source only · source: https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration <!-- k:08a954da -->
- [ ] `docs/glossary.md:3` — One sentence per term, alphabetised. · why: paragraph has no citation · source: — <!-- k:e1cc374e -->
- [ ] `docs/glossary.md:3` — Terms define usage in this course, not the whole industry. · why: paragraph has no citation · source: — <!-- k:380d9ac9 -->
- [ ] `docs/index.md:3` — For senior engineers and architects. · why: paragraph has no citation · source: — <!-- k:7a182110 -->
- [ ] `docs/index.md:3` — Eight modules, each with a runnable example, a trade-off table and references. · why: paragraph has no citation · source: — <!-- k:c39956ad -->
- [ ] `docs/index.md:3` — Version researched: Spring Boot 4.2.x, with 3.5 migration notes. · why: paragraph has no citation · source: — <!-- k:6c7d18a0 -->

## P2 — verify when convenient (wording, number or version risk) (57)

- [ ] `BRIEF.md:44` — - The **lobby** — Actuator — is only a view onto all of it, and by default shows one page: `/actuator/health` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:3ab2a477 -->
- [ ] `BRIEF.md:78` — Depending on configuration, metrics are **pulled** (Prometheus scrapes `/actuator/prometheus`, which must be exposed)  or **pushed** over OTLP to `management.otlp.metr... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.micrometer.io/micrometer/reference/implementations/otlp.html <!-- k:d03bf176 -->
- [ ] `BRIEF.md:81` — By default Spring Boot samples only 10% of requests, and with OpenTelemetry the default sampler is `parent-based-trace-id-ratio` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:3cdcd7be -->
- [ ] `BRIEF.md:96` — - **OTel Java agent**: zero code change, bytecode instrumentation, but it must match library versions and complicates native images and AOT caches . · why: absolute wording — confirm the source says exactly this · source: https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:8235dac0 -->
- [ ] `BRIEF.md:103` — - Kubernetes deployments wiring `/actuator/health/liveness` and `/actuator/health/readiness` to probes; the docs warn that liveness must not depend on external systems . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:06f59d50 -->
- [ ] `BRIEF.md:117` — - Sensible defaults: health only over HTTP, 10% trace sampling, a composite registry . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:8a6ad6cc -->
- [ ] `BRIEF.md:123` — - Spring Boot does **not** auto-export OpenTelemetry metrics or logs, and only auto-configures trace export in combination with Micrometer Tracing . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:c60b7826 -->
- [ ] `BRIEF.md:139` — 3.5 documents its tracing configuration on a separate page, so migration work must diff the two . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html <!-- k:9ce74312 -->
- [ ] `FOCUS.md:6` — Only `health` is exposed over HTTP by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:9e9d834c -->
- [ ] `FOCUS.md:12` — Liveness must not check external systems; readiness is where dependency checks belong . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b81d2934 -->
- [ ] `INTERVIEW.md:10` — Defaults are narrow: only `health` is exposed over HTTP . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:d04bbc74 -->
- [ ] `INTERVIEW.md:10` — **Rubric** — Weak: names endpoints only. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:de4f87aa -->
- [ ] `INTERVIEW.md:22` — **Model answer** — Exposure over HTTP is `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:21ad6221 -->
- [ ] `INTERVIEW.md:22` — **Follow-up** — What does `read-only` do to `loggers`? · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:43646945 -->
- [ ] `INTERVIEW.md:22` — **Rubric** — Weak: says health only. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:53a9c525 -->
- [ ] `INTERVIEW.md:46` — With OpenTelemetry the default sampler is `parent-based-trace-id-ratio`, so a child follows its parent and only roots are sampled at that probability . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:fb0db34b -->
- [ ] `INTERVIEW.md:67` — **Red flags** — Thinks metrics are always pushed. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:0813b2e6 -->
- [ ] `INTERVIEW.md:88` — Spring Boot does not auto-export OTel metrics or logs, and auto-configures OTel trace export only together with Micrometer Tracing . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:da69cbe4 -->
- [ ] `INTERVIEW.md:111` — **Model answer** — Low-cardinality keys become metric tags; high-cardinality keys become span attributes only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:64e42089 -->
- [ ] `INTERVIEW.md:144` — **Rubric** — Weak: property only. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:78a1674e -->
- [ ] `INTERVIEW.md:164` — **Red flags** — "Duplicate is impossible." **Rubric** — Weak: unaware. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:900c7155 -->
- [ ] `INTERVIEW.md:223` — **Model answer** — Expose only what is needed and use the opt-in access model ; put a security chain in front with `EndpointRequest` matchers, leaving `/health` anonym... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:a3abdd55 -->
- [ ] `INTERVIEW.md:223` — **Follow-up** — Which single endpoint would you never enable here? · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:a9b68fb4 -->
- [ ] `INTERVIEW.md:235` — **Red flags** — Thinks it is only a cosmetic change. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:97b50ecb -->
- [ ] `LEARNING-PATH.md:22` — - Defaults you inherit silently: only `health` is exposed over HTTP ; trace sampling is 10% . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:4d14b0ba -->
- [ ] `LEARNING-PATH.md:63` — - Default exposure over HTTP/JMX is `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b57eb831 -->
- [ ] `LEARNING-PATH.md:66` — - `management.endpoint.<id>.access` takes `none`, `read-only` or `unrestricted` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b778ef06 -->
- [ ] `LEARNING-PATH.md:67` — **Real-time example** — expose a small, read-only set and prove the rest is gone: · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:f5a8d4ae -->
- [ ] `LEARNING-PATH.md:99` — What does `access=read-only` change versus `exposure.include`? · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:30d54937 -->
- [ ] `LEARNING-PATH.md:102` — The management context has its own web infrastructure, so a probe can succeed while the app cannot serve .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:cfcae05e -->
- [ ] `LEARNING-PATH.md:117` — - The docs are explicit: liveness must not depend on external systems, because a failed liveness probe triggers a restart . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:90adea28 -->
- [ ] `LEARNING-PATH.md:157` — Why must liveness not check the database? · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:8c8661fe -->
- [ ] `LEARNING-PATH.md:162` — Turning on `show-details: always` on a public endpoint: details are what `show-details` gates . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/api/rest/actuator/health.html <!-- k:f6f164b0 -->
- [ ] `LEARNING-PATH.md:177` — - Prometheus is pull: `/actuator/prometheus` must be exposed, and is not by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:5256e485 -->
- [ ] `LEARNING-PATH.md:217` — **Why it matters** — Two instrumentation paths (metrics + tracing) drift; one observation cannot. · why: absolute wording — confirm the source says exactly this · source: https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/ <!-- k:c265af9c -->
- [ ] `LEARNING-PATH.md:222` — - `lowCardinalityKeyValue` is for metric tags; `highCardinalityKeyValue` is for span attributes only — the API tells you which is which . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:0a8c061f -->
- [ ] `LEARNING-PATH.md:281` — - The OTel sampler is configurable (`always-on`, `trace-id-ratio`, `parent-based-*`), with `parent-based-trace-id-ratio` as default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:aa6ec27e -->
- [ ] `LEARNING-PATH.md:333` — - With Spring Security on the classpath and no other `SecurityFilterChain`, Boot secures all actuators except `/health` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:f455df44 -->
- [ ] `LEARNING-PATH.md:424` — What must you install for OTLP logs? · why: absolute wording — confirm the source says exactly this · source: https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:fcca4d37 -->
- [ ] `docs/01-three-signals.md:38` — The 404 is the documented default: only `health` is exposed over HTTP . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:8ebbaca7 -->
- [ ] `docs/02-actuator-surface.md:13` — Boot's defaults are asymmetric: exposure is narrow (`health` only) while access is broad (everything except `shutdown` and `heapdump` is `unrestricted`) . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:a72d9676 -->
- [ ] `docs/02-actuator-surface.md:44` — The `prometheus` endpoint is not available by default and must be exposed ; `env` returns 404 because it is neither exposed nor permitted . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:32ab68cb -->
- [ ] `docs/02-actuator-surface.md:53` — The docs are explicit about the consequence: with a separate management context the endpoints do not share the application's web infrastructure, so a probe can succeed... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:bb73c5e0 -->
- [ ] `docs/02-actuator-surface.md:78` — - `shutdown` and `heapdump` are the only endpoints not unrestricted by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:40561003 -->
- [ ] `docs/03-health-and-probes.md:13` — The documentation is unusually blunt about the consequence: liveness must not depend on external systems, because a failed liveness probe causes a restart . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:fda03676 -->
- [ ] `docs/03-health-and-probes.md:72` — Setting `show-details: always` on a public health endpoint; details are exactly what `show-details` gates . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/api/rest/actuator/health.html <!-- k:7cfdc9b6 -->
- [ ] `docs/03-health-and-probes.md:79` — - Liveness: process health only. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:d54040c3 -->
- [ ] `docs/04-metrics.md:61` — Exemplars are supported, and with Micrometer Tracing on the classpath the context provider is auto-configured; by default only sampled traces are attached, controlled ... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:d0ca2c13 -->
- [ ] `docs/04-metrics.md:80` — Forgetting that the Prometheus endpoint must be exposed and enabled — scraping a 404 is the usual first symptom . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:0783d2a2 -->
- [ ] `docs/06-tracing.md:13` — A distributed trace is only as good as its weakest propagation hop. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html · https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:4f06bc74 -->
- [ ] `docs/06-tracing.md:30` — Spring Boot samples only 10% of requests by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:1ac4b896 -->
- [ ] `docs/06-tracing.md:30` — The other documented samplers are `always-on`, `always-off`, `trace-id-ratio`, `parent-based-always-on` and `parent-based-always-off` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:2871ce7c -->
- [ ] `docs/07-security-and-operations.md:13` — Spring Boot mitigates the obvious case: with Spring Security on the classpath and no other `SecurityFilterChain`, all actuators except `/health` are secured by auto-co... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:99b6275e -->
- [ ] `docs/07-security-and-operations.md:82` — Turning on `show-details: always` on a public health endpoint and exposing downstream component details . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/api/rest/actuator/health.html <!-- k:a8d74bbf -->
- [ ] `docs/glossary.md:5` — - **Access (endpoint)** — What an available endpoint permits: `none`, `read-only` or `unrestricted`, set per endpoint or by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:1ece9972 -->
- [ ] `docs/glossary.md:18` — - **Exposure** — Whether an endpoint is reachable over HTTP or JMX; defaults to `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:68fa0cf0 -->
- [ ] `docs/glossary.md:23` — - **Liveness** — The health group that answers "should this process be restarted?"; must not check external systems . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:196a5521 -->

## P3 — agent-flagged analysis / unverified (keep or relabel) (26)

- [ ] `BRIEF.md:47` — Here too, metrics and traces keep being recorded and exported even if `/actuator` is locked down — a distinction that matters in security reviews (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:caf2b05e -->
- [ ] `BRIEF.md:98` — Choose it when the backend is Zipkin or the estate is already Brave-based (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:41c3f011 -->
- [ ] `FOCUS.md:43` — A perfectly wired pipeline full of low-value metrics is still unobservable (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:dd451aa1 -->
- [ ] `INTERVIEW.md:3` — Facts carry the source id; judgement is marked `(analysis)`. · why: agent marked this as analysis/unverified · source: — <!-- k:94cfcd25 -->
- [ ] `INTERVIEW.md:77` — So an upgrade is a property diff, not a class refactor (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html · https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html <!-- k:a6138370 -->
- [ ] `INTERVIEW.md:111` — That is the API encoding the cost model: a tag value multiplies series, an attribute does not (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:f0a9f968 -->
- [ ] `INTERVIEW.md:144` — Doing it later means some meters lack the tag and your queries silently miss them (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:79af43d5 -->
- [ ] `INTERVIEW.md:174` — Finally check that both services agree on the propagation format (W3C vs B3) (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:438e0097 -->
- [ ] `INTERVIEW.md:187` — Direct is fewer components ; a collector centralises filtering, sampling and backend swaps without app changes (analysis). · why: agent marked this as analysis/unverified · source: https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:92837933 -->
- [ ] `INTERVIEW.md:235` — So dashboards and alerts keyed on old names are the risk, not the data (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:4fa49b31 -->
- [ ] `INTERVIEW.md:260` — Name the layer you added to — a metric tag, a span attribute, or a log field — and why that layer (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:c8762562 -->
- [ ] `INTERVIEW.md:293` — That reframes the argument from tooling to outcomes (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:9fd79f06 -->
- [ ] `LEARNING-PATH.md:53` — **Pitfalls** — Assuming "we added Actuator" means "we have observability": the actuator starter alone exports nothing anywhere (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:0358329f -->
- [ ] `LEARNING-PATH.md:106` — **Pitfalls** — Exposing `*` to make a dashboard work (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:32cfcff3 -->
- [ ] `LEARNING-PATH.md:106` — Forgetting that a separate port still needs network policy, not just a property (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:0c519e5b -->
- [ ] `LEARNING-PATH.md:271` — **Pitfalls** — High-cardinality values in `lowCardinalityKeyValue`, which lands them on metrics (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:47d20f9e -->
- [ ] `LEARNING-PATH.md:325` — Turning sampling to 1.0 in production without a plan (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:5ce4904f -->
- [ ] `LEARNING-PATH.md:379` — it means absent, which is different from authorised (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:e061cc7b -->
- [ ] `LEARNING-PATH.md:430` — **Pitfalls** — Migrating dependencies and properties in the same change (analysis). · why: agent marked this as analysis/unverified · source: https://endoflife.date/spring-boot <!-- k:dd32b7c8 -->
- [ ] `LEARNING-PATH.md:490` — - No official guidance was found on choosing direct-to-backend versus via-collector; that remains an `(analysis)` decision in Module 8. · why: agent marked this as analysis/unverified · source: — <!-- k:7236f75c -->
- [ ] `docs/01-three-signals.md:13` — Getting that order right is what makes a later backend swap cheap (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:bd49104c -->
- [ ] `docs/02-actuator-surface.md:71` — Network position is not authorisation (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:6b409bf4 -->
- [ ] `docs/04-metrics.md:13` — Metrics are cheap to emit and expensive to keep: every distinct tag combination is a series someone pays to store and query (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:7c18f8ac -->
- [ ] `docs/07-security-and-operations.md:13` — It is a control plane wearing a JSON content type (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:fbe3d4a3 -->
- [ ] `docs/07-security-and-operations.md:80` — It proves the endpoint is absent, not that access is controlled (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:6ec1f9ca -->
- [ ] `docs/08-architecture.md:77` — Migrating dependency and properties in one change, so a failure has two possible causes (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:9876b6df -->

## Suggested sample (optional extra coverage)

| # | where | claim | open this |
|---|---|---|---|
| 1 | `BRIEF.md:37` | Think of the application as a building with one wiring closet (Observation), a set of meters on the wall (Micrometer registries), a ship-to address (exporter/OTLP or P... | — |
| 2 | `BRIEF.md:47` | Limits of the analogy: the building's meters keep working when the lobby is closed. | — |
| 3 | `BRIEF.md:93` | - **OTel community starter**: instruments some technologies itself; stable as a project but pulls alpha-suffixed dependencies, and on Spring Boot 3.5+ it needs the OTe... | https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration |
| 4 | `BRIEF.md:133` | - 3.5.x is out of OSS support while commercial support continues; treating it as "current" is a support risk  (community-maintained dates — verify before relying on th... | https://endoflife.date/spring-boot |
| 5 | `BRIEF.md:144` | - Property renames, not class renames, are the migration hazard between 3.5 and 4.x (analysis, verifiable against S13 and S4). | — |
| 6 | `FOCUS.md:43` | Its limits: this model says nothing about *what* to measure. | — |
| 7 | `INTERVIEW.md:3` | Answers name the trade-off, not just the mechanism. | — |
| 8 | `INTERVIEW.md:199` | The OTel community starter is stable but pulls alpha-suffixed dependencies and needs the OTel BOM on Spring Boot 3.5+ . | https://opentelemetry.io/docs/zero-code/java/spring-boot-starter/declarative-configuration |
| 9 | `INTERVIEW.md:260` | **What the interviewer is testing** — whether you close loops. | — |
| 10 | `INTERVIEW.md:260` | **Model answer** — Structure: the symptom as seen by users, the question you could not answer, the smallest instrumentation that would have answered it, and what you c... | — |

## Sign-off

- [ ] every P1 item is verified, corrected, or removed
- [ ] at least 10 claims were opened against their cited URL
- [ ] anything unverifiable is published as `Unverified`, not deleted
- [ ] diagrams still read correctly with animation disabled

Reviewer: ____________________   Date: __________   Folder: `../../learn/spring-boot-actuator-observability`
