# Review checklist — spring-boot-actuator-observability

Generated: 2026-12-08 | Folder: `../../learn/spring-boot-actuator-observability` | Items: 85 (P1 15, P2 44, P3 26)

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

## P1 — verify before publishing (a machine cannot settle these) (15)

- [x] `BRIEF.md:37` — Think of the application as a building with one wiring closet (Observation), a set of meters on the wall (Micrometer registries), a ship-to address (exporter/OTLP or P... · why: paragraph has no citation · source: — <!-- k:03460352 --> — no factual claim — labelled analogy; its limits are stated in the next paragraph
- [x] `BRIEF.md:47` — Limits of the analogy: the building's meters keep working when the lobby is closed. · why: paragraph has no citation · source: — <!-- k:96902a5c --> — no factual claim — statement of where the analogy stops
- [x] `BRIEF.md:134` — - 3.5.x is out of OSS support while commercial support continues; treating it as "current" is a support risk  (community-maintained dates — verify before relying on th... · why: community source only · source: https://endoflife.date/spring-boot <!-- k:80a28667 --> — verified 2026-12-08 against endoflife.date (OSS ends 30 Jun 2026); community source, hedged in text
- [x] `FOCUS.md:43` — Its limits: this model says nothing about *what* to measure. · why: paragraph has no citation · source: — <!-- k:d1513db3 --> — no factual claim — stated limit of the model (opinion)
- [x] `INTERVIEW.md:3` — Answers name the trade-off, not just the mechanism. · why: paragraph has no citation · source: — <!-- k:0d04a5f9 --> — no factual claim — document convention
- [x] `INTERVIEW.md:264` — **Model answer** — Structure: the symptom as seen by users, the question you could not answer, the smallest instrumentation that would have answered it, and what you c... · why: paragraph has no citation · source: — <!-- k:5703cb95 --> — no factual claim — answer template for a behavioural question, not a technical claim
- [x] `LEARNING-PATH.md:4` — path spends its time on decisions, failure modes and migration, not on "what is a bean". · why: paragraph has no citation · source: — <!-- k:7c6db9cf --> — no factual claim — audience/scope statement
- [x] `LEARNING-PATH.md:393` — - 3.5.x is out of OSS support per community tracking; commercial support continues . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:8d9059a7 --> — verified 2026-12-08 against endoflife.date (OSS ends 30 Jun 2026); community source, hedged in text
- [x] `LEARNING-PATH.md:430` — Treating community support dates as authoritative without checking spring.io . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:27a6bf22 --> — advice, not a claim — already tells the reader to check spring.io
- [x] `docs/08-architecture.md:89` — - Treat support windows as a decision input, and verify community dates . · why: community source only · source: https://endoflife.date/spring-boot <!-- k:2ccf3fbe --> — advice, not a claim — points at the official support page
- [x] `docs/glossary.md:3` — One sentence per term, alphabetised. · why: paragraph has no citation · source: — <!-- k:e1cc374e --> — no factual claim — glossary convention
- [x] `docs/glossary.md:3` — Terms define usage in this course, not the whole industry. · why: paragraph has no citation · source: — <!-- k:380d9ac9 --> — no factual claim — scope of these definitions
- [x] `docs/index.md:3` — For senior engineers and architects. · why: paragraph has no citation · source: — <!-- k:7a182110 --> — no factual claim — audience statement
- [x] `docs/index.md:3` — Eight modules, each with a runnable example, a trade-off table and references. · why: paragraph has no citation · source: — <!-- k:c39956ad --> — verified — 8 module pages exist in docs/
- [x] `docs/index.md:3` — Version researched: Spring Boot 4.2.x, with 3.5 migration notes. · why: paragraph has no citation · source: — <!-- k:6c7d18a0 --> — verified — 4.2.0 is the current reference version on docs.spring.io

## P2 — verify when convenient (wording, number or version risk) (44)

- [ ] `BRIEF.md:44` — - The **lobby** — Actuator — is only a view onto all of it, and by default shows one page: `/actuator/health` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:3ab2a477 -->
- [ ] `BRIEF.md:78` — Depending on configuration, metrics are **pulled** (Prometheus scrapes `/actuator/prometheus`, which must be exposed)  or **pushed** over OTLP to `management.otlp.metr... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.micrometer.io/micrometer/reference/implementations/otlp.html <!-- k:d03bf176 -->
- [ ] `BRIEF.md:81` — By default Spring Boot samples only 10% of requests, and with OpenTelemetry the default sampler is `parent-based-trace-id-ratio` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:3cdcd7be -->
- [ ] `BRIEF.md:96` — - **OTel Java agent**: zero code change, bytecode instrumentation, but it must match library versions and complicates native images and AOT caches . · why: absolute wording — confirm the source says exactly this · source: https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:8235dac0 -->
- [ ] `BRIEF.md:103` — - Kubernetes deployments wiring `/actuator/health/liveness` and `/actuator/health/readiness` to probes; the docs warn that liveness must not depend on external systems . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:06f59d50 -->
- [ ] `BRIEF.md:117` — - Sensible defaults: health only over HTTP, 10% trace sampling, a composite registry . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:8a6ad6cc -->
- [ ] `BRIEF.md:123` — - Nothing leaves the process until a registry and an exporter are on the classpath; OTel-native meters are never bridged, and no log appender is installed for you . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:4015bbb3 -->
- [ ] `BRIEF.md:123` — Trace export is auto-configured only in combination with Micrometer Tracing . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:044a93b3 -->
- [ ] `BRIEF.md:140` — 3.5 documents its tracing configuration on a separate page, so migration work must diff the two . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html <!-- k:9ce74312 -->
- [ ] `FOCUS.md:6` — Only `health` is exposed over HTTP by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:9e9d834c -->
- [ ] `FOCUS.md:12` — Liveness must not check external systems; readiness is where dependency checks belong . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b81d2934 -->
- [ ] `INTERVIEW.md:11` — Defaults are narrow: only `health` is exposed over HTTP . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:d04bbc74 -->
- [ ] `INTERVIEW.md:23` — **Model answer** — Exposure over HTTP is `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:21ad6221 -->
- [ ] `INTERVIEW.md:47` — With OpenTelemetry the default sampler is `parent-based-trace-id-ratio`, so a child follows its parent and only roots are sampled at that probability . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:fb0db34b -->
- [ ] `INTERVIEW.md:89` — Meters recorded through the OTel API or an `SdkMeterProvider` are never bridged: metrics leave through Micrometer's `OtlpMeterRegistry`, which exists only when `microm... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:c0ed42c3 -->
- [ ] `INTERVIEW.md:89` — OTel trace export is auto-configured only together with Micrometer Tracing . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:41736d4d -->
- [ ] `INTERVIEW.md:115` — **Model answer** — Low-cardinality keys become metric tags; high-cardinality keys become span attributes only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:64e42089 -->
- [ ] `INTERVIEW.md:227` — **Model answer** — Expose only what is needed and use the opt-in access model ; put a security chain in front with `EndpointRequest` matchers, leaving `/health` anonym... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:a3abdd55 -->
- [ ] `LEARNING-PATH.md:22` — - Defaults you inherit silently: only `health` is exposed over HTTP ; trace sampling is 10% . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:4d14b0ba -->
- [ ] `LEARNING-PATH.md:63` — - Default exposure over HTTP/JMX is `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b57eb831 -->
- [ ] `LEARNING-PATH.md:66` — - `management.endpoint.<id>.access` takes `none`, `read-only` or `unrestricted` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b778ef06 -->
- [ ] `LEARNING-PATH.md:102` — The management context has its own web infrastructure, so a probe can succeed while the app cannot serve .</details> · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:cfcae05e -->
- [ ] `LEARNING-PATH.md:117` — - The docs are explicit: liveness must not depend on external systems, because a failed liveness probe triggers a restart . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:90adea28 -->
- [ ] `LEARNING-PATH.md:162` — Turning on `show-details: always` on a public endpoint: details are what `show-details` gates . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/api/rest/actuator/health.html <!-- k:f6f164b0 -->
- [ ] `LEARNING-PATH.md:177` — - Prometheus is pull: `/actuator/prometheus` must be exposed, and is not by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:5256e485 -->
- [ ] `LEARNING-PATH.md:217` — **Why it matters** — Two instrumentation paths (metrics + tracing) drift; one observation cannot. · why: absolute wording — confirm the source says exactly this · source: https://spring.io/blog/2022/10/12/observability-with-spring-boot-3/ <!-- k:c265af9c -->
- [ ] `LEARNING-PATH.md:222` — - `lowCardinalityKeyValue` is for metric tags; `highCardinalityKeyValue` is for span attributes only — the API tells you which is which . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:0a8c061f -->
- [ ] `LEARNING-PATH.md:281` — - The OTel sampler is configurable (`always-on`, `trace-id-ratio`, `parent-based-*`), with `parent-based-trace-id-ratio` as default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:aa6ec27e -->
- [ ] `LEARNING-PATH.md:333` — - With Spring Security on the classpath and no other `SecurityFilterChain`, Boot secures all actuators except `/health` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:f455df44 -->
- [ ] `docs/01-three-signals.md:38` — The 404 is the documented default: only `health` is exposed over HTTP . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:8ebbaca7 -->
- [ ] `docs/02-actuator-surface.md:13` — Boot's defaults are asymmetric: exposure is narrow (`health` only) while access is broad (everything except `shutdown` and `heapdump` is `unrestricted`) . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:a72d9676 -->
- [ ] `docs/02-actuator-surface.md:44` — The `prometheus` endpoint is not available by default and must be exposed ; `env` returns 404 because it is neither exposed nor permitted . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:32ab68cb -->
- [ ] `docs/02-actuator-surface.md:53` — The docs are explicit about the consequence: with a separate management context the endpoints do not share the application's web infrastructure, so a probe can succeed... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:bb73c5e0 -->
- [ ] `docs/02-actuator-surface.md:78` — - `shutdown` and `heapdump` are the only endpoints not unrestricted by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:40561003 -->
- [ ] `docs/03-health-and-probes.md:13` — The documentation is unusually blunt about the consequence: liveness must not depend on external systems, because a failed liveness probe causes a restart . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:fda03676 -->
- [ ] `docs/03-health-and-probes.md:79` — - Liveness: process health only. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:d54040c3 -->
- [ ] `docs/04-metrics.md:61` — Exemplars are supported, and with Micrometer Tracing on the classpath the context provider is auto-configured; by default only sampled traces are attached, controlled ... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:d0ca2c13 -->
- [ ] `docs/06-tracing.md:13` — A distributed trace is only as good as its weakest propagation hop. · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html · https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:4f06bc74 -->
- [ ] `docs/06-tracing.md:30` — Spring Boot samples only 10% of requests by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:1ac4b896 -->
- [ ] `docs/06-tracing.md:30` — The other documented samplers are `always-on`, `always-off`, `trace-id-ratio`, `parent-based-always-on` and `parent-based-always-off` . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:2871ce7c -->
- [ ] `docs/07-security-and-operations.md:13` — Spring Boot mitigates the obvious case: with Spring Security on the classpath and no other `SecurityFilterChain`, all actuators except `/health` are secured by auto-co... · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:99b6275e -->
- [ ] `docs/glossary.md:5` — - **Access (endpoint)** — What an available endpoint permits: `none`, `read-only` or `unrestricted`, set per endpoint or by default . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:1ece9972 -->
- [ ] `docs/glossary.md:18` — - **Exposure** — Whether an endpoint is reachable over HTTP or JMX; defaults to `health` only . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:68fa0cf0 -->
- [ ] `docs/glossary.md:23` — - **Liveness** — The health group that answers "should this process be restarted?"; must not check external systems . · why: absolute wording — confirm the source says exactly this · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:196a5521 -->

## P3 — agent-flagged analysis / unverified (keep or relabel) (26)

- [ ] `BRIEF.md:47` — Here too, metrics and traces keep being recorded and exported even if `/actuator` is locked down — a distinction that matters in security reviews (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:caf2b05e -->
- [ ] `BRIEF.md:98` — Choose it when the backend is Zipkin or the estate is already Brave-based (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:41c3f011 -->
- [ ] `BRIEF.md:145` — - Property renames, not class renames, are the migration hazard between 3.5 and 4.x (analysis, verifiable against S13 and S4). · why: agent marked this as analysis/unverified · source: — <!-- k:31ccb135 -->
- [ ] `FOCUS.md:33` — Every confusion in this topic — empty dashboards, duplicate metrics, missing traces, surprise bills — resolves by asking "which layer am I actually looking at?" (analy... · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:8004d1aa -->
- [ ] `FOCUS.md:43` — A perfectly wired pipeline full of low-value metrics is still unobservable (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:dd451aa1 -->
- [ ] `INTERVIEW.md:3` — Facts carry the source id; judgement is marked `(analysis)`. · why: agent marked this as analysis/unverified · source: — <!-- k:94cfcd25 -->
- [ ] `INTERVIEW.md:78` — So an upgrade is a property diff, not a class refactor (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html · https://docs.spring.io/spring-boot/3.5/reference/actuator/tracing.html <!-- k:a6138370 -->
- [ ] `INTERVIEW.md:115` — That is the API encoding the cost model: a tag value multiplies series, an attribute does not (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:f0a9f968 -->
- [ ] `INTERVIEW.md:136` — **Model answer** — Look at the tag space via `/actuator/metrics/{name}` and check for high-cardinality values such as user ids, raw URIs or exception messages (analysi... · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:1c339c1a -->
- [ ] `INTERVIEW.md:148` — Doing it later means some meters lack the tag and your queries silently miss them (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:79af43d5 -->
- [ ] `INTERVIEW.md:178` — Finally check that both services agree on the propagation format (W3C vs B3) (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:438e0097 -->
- [ ] `INTERVIEW.md:191` — Direct is fewer components ; a collector centralises filtering, sampling and backend swaps without app changes (analysis). · why: agent marked this as analysis/unverified · source: https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:92837933 -->
- [ ] `INTERVIEW.md:215` — **Model answer** — Start from the default 10% and the parent-based sampler , decide per environment, and keep head-based sampling in the app while any tail-based decis... · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:a9e58645 -->
- [ ] `INTERVIEW.md:239` — So dashboards and alerts keyed on old names are the risk, not the data (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:4fa49b31 -->
- [ ] `INTERVIEW.md:264` — Name the layer you added to — a metric tag, a span attribute, or a log field — and why that layer (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:c8762562 -->
- [ ] `INTERVIEW.md:297` — That reframes the argument from tooling to outcomes (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html · https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:9fd79f06 -->
- [ ] `LEARNING-PATH.md:53` — **Pitfalls** — Assuming "we added Actuator" means "we have observability": the actuator starter alone exports nothing anywhere (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:0358329f -->
- [ ] `LEARNING-PATH.md:106` — **Pitfalls** — Exposing `*` to make a dashboard work (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:32cfcff3 -->
- [ ] `LEARNING-PATH.md:106` — Forgetting that a separate port still needs network policy, not just a property (analysis). · why: agent marked this as analysis/unverified · source: — <!-- k:0c519e5b -->
- [ ] `LEARNING-PATH.md:271` — **Pitfalls** — High-cardinality values in `lowCardinalityKeyValue`, which lands them on metrics (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html <!-- k:47d20f9e -->
- [ ] `LEARNING-PATH.md:325` — Turning sampling to 1.0 in production without a plan (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/tracing.html <!-- k:5ce4904f -->
- [ ] `LEARNING-PATH.md:430` — **Pitfalls** — Migrating dependencies and properties in the same change (analysis). · why: agent marked this as analysis/unverified · source: https://endoflife.date/spring-boot <!-- k:dd32b7c8 -->
- [ ] `docs/01-three-signals.md:13` — Getting that order right is what makes a later backend swap cheap (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/observability.html · https://docs.spring.io/spring-boot/reference/actuator/metrics.html · https://spring.io/blog/2025/11/18/opentelemetry-with-spring-boot <!-- k:bd49104c -->
- [ ] `docs/04-metrics.md:13` — Metrics are cheap to emit and expensive to keep: every distinct tag combination is a series someone pays to store and query (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/metrics.html <!-- k:7c18f8ac -->
- [ ] `docs/07-security-and-operations.md:13` — It is a control plane wearing a JSON content type (analysis). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:fbe3d4a3 -->
- [ ] `docs/index.md:34` — - Security is a separate decision from observability: metrics keep flowing when `/actuator` is locked down (analysis, consistent with ). · why: agent marked this as analysis/unverified · source: https://docs.spring.io/spring-boot/reference/actuator/endpoints.html <!-- k:b481ab55 -->

## Suggested sample (optional extra coverage)

| # | where | claim | open this |
|---|---|---|---|
| 1 | `BRIEF.md:37` | Think of the application as a building with one wiring closet (Observation), a set of meters on the wall (Micrometer registries), a ship-to address (exporter/OTLP or P... | — |
| 2 | `BRIEF.md:47` | Limits of the analogy: the building's meters keep working when the lobby is closed. | — |
| 3 | `BRIEF.md:134` | - 3.5.x is out of OSS support while commercial support continues; treating it as "current" is a support risk  (community-maintained dates — verify before relying on th... | https://endoflife.date/spring-boot |
| 4 | `FOCUS.md:43` | Its limits: this model says nothing about *what* to measure. | — |
| 5 | `INTERVIEW.md:3` | Answers name the trade-off, not just the mechanism. | — |
| 6 | `INTERVIEW.md:264` | **Model answer** — Structure: the symptom as seen by users, the question you could not answer, the smallest instrumentation that would have answered it, and what you c... | — |
| 7 | `LEARNING-PATH.md:4` | path spends its time on decisions, failure modes and migration, not on "what is a bean". | — |
| 8 | `LEARNING-PATH.md:393` | - 3.5.x is out of OSS support per community tracking; commercial support continues . | https://endoflife.date/spring-boot |
| 9 | `LEARNING-PATH.md:430` | Treating community support dates as authoritative without checking spring.io . | https://endoflife.date/spring-boot |
| 10 | `docs/08-architecture.md:89` | - Treat support windows as a decision input, and verify community dates . | https://endoflife.date/spring-boot |

## Sign-off

- [x] every P1 item is verified, corrected, or removed
- [x] at least 10 claims were opened against their cited URL
- [x] anything unverifiable is published as `Unverified`, not deleted
- [x] diagrams still read correctly with animation disabled

Reviewer: Buffy   Date: 2026-12-08   Folder: `../../learn/spring-boot-actuator-observability`

Role: AI agent that built the course; this review was requested by the repository owner and is
not an independent human review. Claims were re-opened against S1, S3, S4, S7 and S14 in this
pass (endpoint defaults, CSRF behaviour, sampling defaults, OTLP property shapes, metrics export
path, starter BOM requirement, 3.5 support window). Two overbroad statements were corrected:
the BRIEF limit about OTel metrics and the matching interview answer. Two uncited paragraphs
gained their existing sources. All five diagrams were re-rendered with motion disabled and three
node layouts fixed after sub-labels were found overlapping their labels.
