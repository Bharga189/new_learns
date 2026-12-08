# Interview bank — Spring Boot Actuator + observability

Senior/architect level. Answers name the trade-off, not just the mechanism. Facts carry the
source id; judgement is marked `(analysis)`.

## Screening

### Q1. What does `spring-boot-starter-actuator` actually give you?

**What the interviewer is testing** — whether you distinguish exposure from instrumentation.
**Model answer** — It adds the production-features module: endpoints such as `health` and
`metrics`, exposed over HTTP or JMX, plus auto-configuration for Micrometer and health
indicators [S1]. It does not by itself export anything to a backend; that needs a registry and
an exporter [S3]. Defaults are narrow: only `health` is exposed over HTTP [S1].
**Follow-up they will ask** — So which dependency makes metrics leave the process?
**Red flags** — "It gives you metrics"; no mention of exposure vs export.
**Rubric** — Weak: names endpoints only. Solid: exposure vs export. Strong: adds default
exposure and the registry/exporter split.

### Q2. Which endpoints are exposed by default, and what about access?

**What the interviewer is testing** — precision on two independent defaults.
**Model answer** — Exposure over HTTP is `health` only [S1]. Access is separate: by default all
endpoints except `shutdown` and `heapdump` are `unrestricted`, so once exposed they allow
everything they support [S1]. The documented opt-in alternative is
`management.endpoints.access.default=none` plus per-endpoint access [S1].
**Follow-up** — What does `read-only` do to `loggers`?
**Red flags** — Treating "exposed" as "safe".
**Rubric** — Weak: says health only. Solid: knows access is separate. Strong: quotes both
defaults and the opt-in model.

### Q3. Difference between liveness and readiness?

**What the interviewer is testing** — probe semantics and blast radius.
**Model answer** — Liveness asks "restart this process?", readiness asks "send it traffic?" [S1].
Spring maps them to the `liveness` and `readiness` health groups [S1]. A failed liveness probe
restarts the instance, which is why the docs forbid external dependency checks there [S1].
Readiness ships with no extra checks; adding them is an application decision [S1].
**Follow-up** — Which status code does readiness return when refusing traffic?
**Red flags** — "Both are health checks."
**Rubric** — Weak: vague. Solid: restart vs traffic. Strong: cites the restart risk and the
503 mapping.

### Q4. Default trace sampling in Spring Boot?

**What the interviewer is testing** — whether you have run tracing in production.
**Model answer** — 10% of requests, set by `management.tracing.sampling.probability` [S4]. With
OpenTelemetry the default sampler is `parent-based-trace-id-ratio`, so a child follows its
parent and only roots are sampled at that probability [S4].
**Follow-up** — Which sampler would you use to force everything on in a load test?
**Red flags** — "100% by default."
**Rubric** — Weak: guesses. Solid: 10%. Strong: adds parent-based behaviour.

### Q5. Where do `traceId` and `spanId` come from in logs?

**What the interviewer is testing** — MDC and correlation mechanics.
**Model answer** — Micrometer Tracing writes them to the MDC; Spring Boot renders them in the
correlation pattern by default [S4]. The keys are `traceId` and `spanId`, and you can replace
the format with `logging.pattern.correlation`, e.g.
`[${spring.application.name:},%X{traceId:-},%X{spanId:-}]` [S4].
**Follow-up** — What happens with Brave if baggage is disabled?
**Red flags** — "The logger adds it automatically."
**Rubric** — Weak: no mechanism. Solid: MDC. Strong: pattern override and the Brave caveat [S4].

### Q6. How do you expose the Prometheus endpoint?

**What the interviewer is testing** — pull vs push.
**Model answer** — Add the Prometheus registry and expose the endpoint; it is not available by
default [S3]. `management.endpoints.web.exposure.include=health,metrics,prometheus`, then
Prometheus scrapes `/actuator/prometheus` [S3].
**Follow-up** — How is that different from OTLP metrics?
**Red flags** — Thinks metrics are always pushed.
**Rubric** — Weak: names the path. Solid: needs exposure. Strong: explains pull semantics.

### Q7. Why 4.x changes the tracing properties?

**What the interviewer is testing** — migration awareness.
**Model answer** — 4.x groups OTLP trace configuration under
`management.opentelemetry.tracing.export.otlp.*` [S4], and 3.5 documents its tracing
configuration separately [S13]. So an upgrade is a property diff, not a class refactor
(analysis).
**Follow-up** — What else does 4.0 add for OTel?
**Red flags** — Unaware of any change.
**Rubric** — Weak: no idea. Solid: knows properties moved. Strong: names both shapes.

### Q8. Does Spring Boot export OpenTelemetry metrics and logs for you?

**What the interviewer is testing** — careful reading of a surprising limit.
**Model answer** — Not in the OTel-native sense. Meters recorded through the OTel API or an
`SdkMeterProvider` are never bridged: metrics leave through Micrometer's `OtlpMeterRegistry`,
which exists only when `micrometer-registry-otlp` (or `spring-boot-starter-opentelemetry`) is on
the classpath, and it exports to a consumer on your local machine by default [S2][S3]. OTel trace
export is auto-configured only together with Micrometer Tracing [S2]. Logs need an appender you
install [S5].
**Follow-up** — So what does the OTel starter contain?
**Red flags** — "Yes, that's what the starter is for."
**Rubric** — Weak: yes. Solid: metrics are Micrometer. Strong: names all three signals and the
appender gap.

## Practitioner

### Q9. How do you instrument a business operation once?

**What the interviewer is testing** — Observation API fluency.
**Model answer** — Inject `ObservationRegistry` and wrap the work:
`Observation.createNotStarted("orders.place", registry).lowCardinalityKeyValue("channel", c).observe(...)` [S2].
That one call produces a metric and, with a tracing bridge, a span [S2][S9].
**Follow-up** — When would you use `@Observed` instead?
**Red flags** — Two separate instrumentation paths.
**Rubric** — Weak: `@Timed`. Solid: Observation. Strong: explains the split of key/value methods.

### Q10. `lowCardinalityKeyValue` vs `highCardinalityKeyValue`?

**What the interviewer is testing** — whether you reason about cardinality.
**Model answer** — Low-cardinality keys become metric tags; high-cardinality keys become span
attributes only [S2]. That is the API encoding the cost model: a tag value multiplies series,
an attribute does not (analysis).
**Follow-up** — Where would a user id go?
**Red flags** — "Both become tags."
**Rubric** — Weak: no distinction. Solid: tags vs attributes. Strong: explains the cost.

### Q11. How do you make percentiles aggregable across instances?

**What the interviewer is testing** — histogram vs client-side percentiles.
**Model answer** — Publish a histogram: `percentiles-histogram` produces buckets suitable for
aggregable approximation, whereas `percentiles` computes values in-process and is not
aggregable across instances [S3]. For SLOs, `management.metrics.distribution.slo.*` publishes a
cumulative histogram with your buckets [S3].
**Follow-up** — What does that cost?
**Red flags** — "Just enable percentiles everywhere."
**Rubric** — Weak: percentiles. Solid: histogram. Strong: adds SLO buckets and cost.

### Q12. A dashboard shows 40,000 time series for one endpoint. Diagnose.

**What the interviewer is testing** — debugging by tag explosion.
**Model answer** — Look at the tag space via `/actuator/metrics/{name}` and check for
high-cardinality values such as user ids, raw URIs or exception messages (analysis; the tag
mechanism is [S3]). Fix at the source, or deny/rename meters with a `MeterFilter` [S3]. Also
check whether histograms were enabled on a high-dimensional meter [S3].
**Follow-up** — Where would you enforce the rule?
**Red flags** — Suggests deleting the dashboard.
**Rubric** — Weak: guesses. Solid: inspects tags. Strong: enforces with `MeterFilter` at the
registry boundary.

### Q13. Where do common tags belong, and why there?

**What the interviewer is testing** — understanding of registration order.
**Model answer** — In a `MeterRegistryCustomizer` (or `management.metrics.tags.*`), so they are
applied before meters are registered [S3]. Doing it later means some meters lack the tag and
your queries silently miss them (analysis).
**Follow-up** — Why do the docs warn Graphite users off the property form?
**Red flags** — Adds tags in a `@PostConstruct`.
**Rubric** — Weak: property only. Solid: customizer. Strong: registration-order reasoning.

### Q14. How do you suppress a noisy observation without deleting the code?

**What the interviewer is testing** — operational control of instrumentation.
**Model answer** — `management.observations.enable.<prefix>=false` disables observations by
name prefix [S2]. For already-instrumented code you can also use an `ObservationPredicate` [S2].
**Follow-up** — What is the risk of a broad prefix?
**Red flags** — Comments out the instrumentation.
**Rubric** — Weak: no idea. Solid: the enable property. Strong: adds the predicate and the
broad-prefix risk.

### Q15. Why do you get duplicate metrics from an annotated controller?

**What the interviewer is testing** — awareness of double instrumentation.
**Model answer** — Spring MVC already observes controller requests, so adding `@Observed`
creates a second observation; the docs call this out and offer two fixes: disable the automatic
instrumentation via properties or an `ObservationPredicate`, or remove the annotation [S2].
**Follow-up** — Where else does this bite?
**Red flags** — "Duplicate is impossible."
**Rubric** — Weak: unaware. Solid: knows the cause. Strong: names both fixes [S2].

### Q16. How would you debug "the trace stops at the service boundary"?

**What the interviewer is testing** — propagation reasoning.
**Model answer** — First check the client construction: a `RestClient`/`WebClient`/`RestTemplate`
built with `new` has no instrumentation, so no `traceparent` is sent [S4][S5]. Then check the
receiving side's sampler: a parent-based sampler keeps the parent's decision [S4]. Finally check
that both services agree on the propagation format (W3C vs B3) (analysis).
**Follow-up** — How do you prove it quickly?
**Red flags** — Blames the backend.
**Rubric** — Weak: vague. Solid: client builders. Strong: sampler plus propagation format.

## Senior / design

### Q17. Choose an export topology for 40 services.

**What the interviewer is testing** — architecture trade-offs under constraints.
**Model answer** — Options are direct export from each service, or a collector between services
and backends. Direct is fewer components [S5]; a collector centralises filtering, sampling and
backend swaps without app changes (analysis). Either way the app-side contract is OTLP, so the
protocol does not change if the decision does [S5].
**Follow-up** — What does the collector cost you operationally?
**Red flags** — "Just use the agent everywhere."
**Rubric** — Weak: picks one. Solid: states both. Strong: names the OTLP contract and the
operational cost.

### Q18. Agent, community starter, or Spring's OTel starter?

**What the interviewer is testing** — knowing the three paths and their maintenance profiles.
**Model answer** — The agent is zero-code but couples to library versions and complicates native
images and AOT caches [S5]. The OTel community starter is stable but pulls alpha-suffixed
dependencies [S5] and needs the OTel BOM on Spring Boot 3.5+ [S14]. Spring's
`spring-boot-starter-opentelemetry` (4.0+) is the Spring-supported path and includes the OTLP
registry and the tracing bridge [S5].
**Follow-up** — What would force you to the agent anyway?
**Red flags** — Unaware a Spring starter exists.
**Rubric** — Weak: names one. Solid: two. Strong: all three with their costs.

### Q19. How do you set a sampling policy you can defend?

**What the interviewer is testing** — cost/coverage reasoning.
**Model answer** — Start from the default 10% and the parent-based sampler [S4], decide per
environment, and keep head-based sampling in the app while any tail-based decision belongs to
the collector/backend (analysis; the sampler list is documented [S4]). State what you lose at
10% — rare failures — and what you pay at 100%.
**Follow-up** — How do you keep a specific customer's traces?
**Red flags** — "100% everywhere."
**Rubric** — Weak: a number. Solid: number plus rationale. Strong: env-specific policy and the
cost of the extremes.

### Q20. How do you secure `/actuator` for an internet-facing service?

**What the interviewer is testing** — layered controls.
**Model answer** — Expose only what is needed and use the opt-in access model [S1]; put a
security chain in front with `EndpointRequest` matchers, leaving `/health` anonymous for
probes [S1]; remember CSRF makes POST endpoints such as `loggers` return 403 by default [S1];
and consider a separate management port with network policy, knowing probes on that port do
not test the app port [S1].
**Follow-up** — Which single endpoint would you never enable here?
**Red flags** — "Firewall is enough."
**Rubric** — Weak: one control. Solid: two. Strong: all four plus the probe caveat.

### Q21. What breaks when you switch semantic conventions?

**What the interviewer is testing** — migration precision.
**Model answer** — `management.observations.conventions=open-telemetry` switches to OTel's
stable conventions, and the docs warn that certain meter-name customisation properties stop
taking effect [S2]. So dashboards and alerts keyed on old names are the risk, not the data
(analysis).
**Follow-up** — What is the safe order of operations?
**Red flags** — Thinks it is only a cosmetic change.
**Rubric** — Weak: no idea. Solid: knows names change. Strong: names the property and the
broken customisations.

### Q22. Why would OTLP logs not appear despite the SDK being configured?

**What the interviewer is testing** — the appender gap.
**Model answer** — Spring Boot configures the OpenTelemetry SDK for OTLP logs but installs no
Logback or Log4j2 appender, so nothing is exported until you add one and wire it to the
`OpenTelemetry` bean [S5].
**Follow-up** — Is that a bug or a design choice?
**Red flags** — Blames the collector.
**Rubric** — Weak: unknown. Solid: appender needed. Strong: names the Logback appender and the
bean wiring.

## Behavioural

### Q23. Tell me about an observability gap you found after an incident.

**What the interviewer is testing** — whether you close loops.
**Model answer** — Structure: the symptom as seen by users, the question you could not answer,
the smallest instrumentation that would have answered it, and what you changed. Name the layer
you added to — a metric tag, a span attribute, or a log field — and why that layer (analysis).
**Follow-up** — How did you prove the fix worked later?
**Red flags** — "We added more logging" with no verification.
**Rubric** — Weak: narrative only. Solid: names the missing signal. Strong: adds proof and a
follow-up check.

### Q24. Describe a time a monitoring change increased cost.

**What the interviewer is testing** — ownership of cardinality and volume.
**Model answer** — Say what multiplied (series, buckets, or sampled spans), how you detected it,
what you removed, and what guard rail you installed — for example a `MeterFilter` to deny
high-cardinality meters [S3].
**Follow-up** — What would you do differently at design time?
**Red flags** — Blames the vendor.
**Rubric** — Weak: anecdote. Solid: cause and fix. Strong: guard rail plus design rule.

### Q25. How do you roll out a tracing change across many teams?

**What the interviewer is testing** — influence and sequencing.
**Model answer** — Sequence: default instrumentation first (free), then business observations,
then sampling policy, then backend/alerts; keep each step reversible and observable in itself.
Cite the platform's own defaults — 10% sampling, parent-based sampler — as the starting point
so teams do not each invent a policy [S4].
**Follow-up** — How do you handle the team that refuses?
**Red flags** — Big-bang rollout.
**Rubric** — Weak: announce it. Solid: sequenced plan. Strong: reversible steps plus a
measurement of adoption.

### Q26. A colleague says "we have Actuator, so we are observable." How do you respond?

**What the interviewer is testing** — clarity without condescension.
**Model answer** — Agree with the part that is true — the endpoints exist [S1] — then separate
the layers: instrumentation (what is measured), registry (where meters live), export (where data
lands) [S2][S3]. Ask which of the three is in place, and what question the team could not
answer last incident. That reframes the argument from tooling to outcomes (analysis).
**Follow-up** — What would you show them first?
**Red flags** — Dismisses the colleague.
**Rubric** — Weak: argues. Solid: separates layers. Strong: reframes to a concrete unanswered
question.
