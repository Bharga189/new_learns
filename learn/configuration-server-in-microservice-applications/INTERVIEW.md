# Interview bank — configuration servers in microservice applications

26 questions across screening, practitioner, senior/design and behavioural rounds. Answers
cite `[S#]` from `SOURCES.md`; the trade-off matters more than the mechanism.

## Screening

### Q1. What is Spring Cloud Config Server?  [screening]

**What the interviewer is testing** — Whether you can describe the product without listing
features.

**Model answer** — It is a Spring Boot application that exposes external configuration over
HTTP as name-value pairs or YAML, embedded with `@EnableConfigServer` [S1]. The client
fetches that configuration at startup and merges it into its Spring `Environment` [S2].
The server reads from an `EnvironmentRepository`, Git by default, so configuration is
versioned and labelled [S4]. It is not a registry, a secret manager or a feature-flag
service, though a Vault backend extends it toward secrets [S5].

**Follow-up they will ask** — What happens to a non-Spring service?

**Red flags** — Describing it as a database, or claiming it pushes configuration into
services.

**Rubric** — weak: "a config server". solid: HTTP API plus repository. strong: adds the
client merge model and the backend abstraction.

### Q2. What are the three coordinates of a request?  [screening]

**What the interviewer is testing** — Basic mental model.

**Model answer** — `{application}`, `{profile}` and `{label}` [S3]. The application maps to
`spring.application.name`, the profile maps to the active profiles as a comma-separated
list, and the label is a backend version selector — for Git, a branch, tag or commit
[S2][S3]. Precedence is Boot's own: active profiles beat defaults and the last profile wins
[S3]. Everything else in the product is a variation on resolving that triple.

**Follow-up they will ask** — What if two files define the same key?

**Red flags** — Confusing label with profile.

**Rubric** — weak: names two of three. solid: all three plus precedence. strong: explains
label-as-version and the `(_)` encoding for slashes.

### Q3. Why is Git the default backend?  [screening]

**What the interviewer is testing** — Whether you understand the design rationale.

**Model answer** — Because Git gives labelled versions of configuration and is accessible to
ordinary tooling, so upgrades and audits come for free [S4]. The server maps the label to a
Git label, making rollback a matter of requesting an older commit or tag [S4]. The same
repository can serve every environment through profiles [S3]. Other backends exist
precisely because some organisations cannot gate configuration on Git review [S6][S5].

**Follow-up they will ask** — What are the limits of a local `file:` repository?

**Red flags** — "Because it's standard" with no versioning rationale.

**Rubric** — weak: "it stores files". solid: history and labels. strong: adds tooling,
rollback semantics and why alternatives exist.

### Q4. How does a Spring Boot client bind to the server?  [screening]

**What the interviewer is testing** — Current practice, not 2019 practice.

**Model answer** — With `spring.config.import=optional:configserver:`, which is the default
way since Boot 2.4; a `bootstrap.properties` is not needed on that path [S2]. The default
location is `http://localhost:8888`, overridable by setting `spring.cloud.config.uri` or by
putting the URL in the import statement, which takes precedence [S2]. Omitting `optional:`
makes startup fail when the server cannot be reached [S2]. The legacy bootstrap path still
exists behind `spring-cloud-starter-bootstrap` [S2].

**Follow-up they will ask** — What is the retry default?

**Red flags** — Only knowing `bootstrap.yml`.

**Rubric** — weak: "add the starter". solid: import property. strong: import precedence,
optional semantics, retry defaults.

### Q5. What does `optional:` actually change?  [screening]

**What the interviewer is testing** — Whether you see configuration as an availability
decision.

**Model answer** — It decides whether a failed fetch degrades or fails: with `optional:` the
application starts using whatever local configuration it has, without it startup aborts [S2].
That is a production decision per service, not a style choice — a payment service and a
batch job can legitimately differ. The bootstrap-era equivalent is
`spring.cloud.config.fail-fast=true` [S2]. Retry only helps when failure is fatal [S2].

**Follow-up they will ask** — How would you choose per service?

**Red flags** — "Always optional, it's safer."

**Rubric** — weak: "it's optional". solid: fail vs degrade. strong: ties it to retry and to
service criticality.

### Q6. Where does remote configuration sit relative to local files?  [screening]

**What the interviewer is testing** — Precedence awareness.

**Model answer** — Remote property sources take precedence over local configuration files by
default, while system properties, environment variables and command-line arguments can still
override them [S12]. That default can be changed: `spring.cloud.config.overrideNone=true`
makes remote sources lowest priority, and `override-system-properties=false` blocks the
higher-level overrides [S12]. The practical consequence is that "it works locally but not in
prod" usually means a remote value is winning [S12]. Know which source wins before debugging
values.

**Follow-up they will ask** — Where would you check what won?

**Red flags** — Assuming local `application.yml` always wins.

**Rubric** — weak: guessing. solid: remote wins over local files. strong: the override
properties and the env/system layer above it.

### Q7. What is a label for, and how do you use one for rollback?  [screening]

**What the interviewer is testing** — Versioning intuition.

**Model answer** — A label selects a version of the configuration in the backend; for Git it
is a branch, tag or commit id [S2][S4]. Deploying with a pinned tag and rolling back by
requesting the previous tag gives configuration rollback without code changes [S4]. Clients
can override it with `spring.cloud.config.label`, including a comma-separated fallback list
[S2]. A label containing `/` must be encoded as `(_)` in the URL [S4].

**Follow-up they will ask** — Which label does a client use by default?

**Red flags** — Treating labels as environments.

**Rubric** — weak: "a branch". solid: tag/commit rollback. strong: client default and the
slash encoding.

### Q8. What does the server return for an application with no files?  [screening]

**What the interviewer is testing** — Knowledge of defaults and failure signalling.

**Model answer** — By default an empty environment with a 200, not an error, because
`spring.cloud.config.server.accept-empty` defaults to true [S3]. Setting it to false turns
missing applications into a 404, which is often what you want for typo detection [S3]. That
setting also interacts with the health indicator, which reports down when it gets no
repository data and `accept-empty` is false [S10]. Choose deliberately: silence or a hard
failure.

**Follow-up they will ask** — Which do you prefer in production?

**Red flags** — Assuming a 404 is the default.

**Rubric** — weak: "404". solid: empty environment. strong: `accept-empty`, health
interaction and the operational trade-off.

## Practitioner

### Q9. Why does a client make more than one request at startup?  [practitioner]

**What the interviewer is testing** — Whether you have actually read logs.

**Model answer** — Boot resolves configuration in two steps: first with the `default`
profile, then with whatever profiles that response activated [S2]. This allows profiles to
be activated by remote configuration, which was impossible when only one request was made
[S2]. The extra request is normal and not a retry or a misconfiguration [S2]. It does mean
startup latency roughly doubles against a slow server.

**Follow-up they will ask** — How would you reduce that cost?

**Red flags** — Treating duplicate requests as a bug.

**Rubric** — weak: "it retries". solid: two-step profile resolution. strong: explains the
design reason and the latency implication.

### Q10. How do you change configuration without restarting services?  [practitioner]

**What the interviewer is testing** — The refresh mechanism end to end.

**Model answer** — Expose the refresh endpoint, then `POST /actuator/refresh`, which
re-fetches configuration, rebinds `@ConfigurationProperties` and clears refresh-scope caches
[S12]. For a fleet, a Git webhook hits `/monitor`, which sends a `RefreshRemoteApplicationEvent`
over Spring Cloud Bus, or posts to each instance's refresh endpoint when Bus is absent
[S9]. `@RefreshScope` beans are lazy proxies re-created on next use, so the change appears
when the bean is next accessed [S12]. Nothing here requires a new image.

**Follow-up they will ask** — What if the client has no refresh endpoint exposed?

**Red flags** — Saying refresh restarts the application.

**Rubric** — weak: "call /refresh". solid: rebinding plus scope. strong: adds the webhook →
monitor → Bus path and the exposure requirement.

### Q11. Which kinds of configuration cannot be refreshed?  [practitioner]

**What the interviewer is testing** — Debugging experience with refresh.

**Model answer** — Constructor-bound `@ConfigurationProperties`, including Java records,
cannot be refreshed [S12]. `HikariDataSource` is in `spring.cloud.refresh.never-refreshable`
by default, so a changed JDBC URL requires a different data source type or a restart [S12].
Removing a property does not propagate on refresh; only keys that still exist are rebound
[S12]. Native images cannot use refresh scope at all and must disable it [S2][S12].

**Follow-up they will ask** — How would you design around the record limitation?

**Red flags** — Claiming everything refreshes.

**Rubric** — weak: "some things". solid: names records and Hikari. strong: adds removal
semantics and the native-image constraint.

### Q12. How does `/monitor` decide which applications to refresh?  [practitioner]

**What the interviewer is testing** — Mechanism plus blast radius.

**Model answer** — The webhook payload lists changed files, and the default strategy maps a
filename like `foo.properties` to the `foo` application, while `application.properties`
targets everything [S9]. That strategy is replaceable through a
`PropertyPathNotificationExtractor` [S9]. It also expires the matched repository's refresh
interval so the next request sees the new commit without waiting for `refreshRate` [S9]. The
event only travels if Spring Cloud Bus is active on the server and on the client [S9].

**Follow-up they will ask** — What if Bus is not on the classpath?

**Red flags** — Assuming a webhook reloads every instance automatically.

**Rubric** — weak: "it refreshes everything". solid: filename-to-app mapping. strong: adds
refresh-interval expiry, Bus requirement and the HTTP notifier fallback.

### Q13. A webhook to `/monitor` returns 403. Why?  [practitioner]

**What the interviewer is testing** — Version-specific operational knowledge.

**Model answer** — Webhook validation is enabled by default and each provider needs its
secret configured; if no secrets are configured at all, every webhook request is rejected
[S9]. GitHub uses an HMAC-SHA256 signature in `X-Hub-Signature-256`, GitLab a plain token
header [S9]. Configure the matching `spring.cloud.config.server.monitor.<provider>.webhook-secret`,
and only then will the signature verify [S9]. Disabling validation globally
(`validation-filter-enabled=false`) is possible but removes the protection [S9].

**Follow-up they will ask** — How do you rotate that secret?

**Red flags** — Blaming network or CSRF first.

**Rubric** — weak: "auth problem". solid: missing secret. strong: names the header/signature
per provider and the property.

### Q14. How do you keep secrets out of the configuration repository?  [practitioner]

**What the interviewer is testing** — Encryption and its boundaries.

**Model answer** — Prefix values with `{cipher}`; the server decrypts them before sending
them, so the repository only holds cipher text [S8]. Use `POST /encrypt` to produce the
cipher text and `POST /decrypt` for verification, with both endpoints secured [S8]. By
default one key serves all applications; per-application keys need a custom
`TextEncryptorLocator` [S8]. For full secret lifecycle — leases, audit, rotation — move the
values to the Vault backend instead [S5].

**Follow-up they will ask** — Where does the key live?

**Red flags** — Believing encryption hides values from anyone with repository access plus
the key.

**Rubric** — weak: "encrypt them". solid: `{cipher}` and server-side decryption. strong:
adds per-app keys, endpoint security and the Vault boundary.

### Q15. What does a client see when decryption fails?  [practitioner]

**What the interviewer is testing** — Failure semantics.

**Model answer** — The value is removed from the property source and an `invalid.<key>`
entry with `<n/a>` is added, deliberately, so cipher text cannot be mistaken for a password
[S8]. That means the application may fall back to a lower-precedence value rather than
fail [S8]. You can disable the prefixing with
`spring.cloud.config.server.encrypt.prefix-invalid-properties=false`, but then the client
receives the dotted, unreadable ciphertext instead [S8]. Either way this is a startup-time
configuration bug, not a runtime error.

**Follow-up they will ask** — How would you alert on it?

**Red flags** — Expecting a 500.

**Rubric** — weak: "it fails". solid: invalid key marker. strong: explains the security
rationale and the fallback consequence.

### Q16. How do you serve several teams from one server?  [practitioner]

**What the interviewer is testing** — Multi-repository design.

**Model answer** — Use `repos` with patterns mapping application names to different Git
repositories; a pattern with no profile matcher gets `/*` appended automatically [S4].
`search-paths` adds sub-directories and supports `{application}` placeholders [S4]. A
repository can be forced to clone at startup with `clone-on-start`, which is per repository
and usually reserved for the ones you cannot afford to have misconfigured [S4]. Test each
pattern explicitly, because overlapping patterns resolve by definition order.

**Follow-up they will ask** — What happens to a request matching no pattern?

**Red flags** — One repository for everything in a multi-team estate.

**Rubric** — weak: "one repo per app". solid: `repos` patterns. strong: adds search paths,
clone-on-start per repo and overlap risk.

### Q17. How do you make config clients survive a server outage?  [practitioner]

**What the interviewer is testing** — Availability design.

**Model answer** — Give the client several server URLs and choose the strategy:
`always` tries the next URL on any failure, `connection-timeout-only` only when the server is
unreachable [S2]. Note that a 401 or 500 from the first server is not retried in the
second case — misconfiguration is distinguished from unavailability [S2]. During an outage
the server itself may still answer from its Git working copy, so the more common failure is
stale rather than missing config [S4]. Whether the client fails at all is still the import
prefix decision [S2].

**Follow-up they will ask** — Why not just retry forever?

**Red flags** — Assuming failover covers permission errors.

**Rubric** — weak: "add a second server". solid: multiple URIs plus strategy. strong: adds
the 4xx/5xx distinction and the local-copy nuance.

### Q18. What does the server's health check actually probe?  [practitioner]

**What the interviewer is testing** — Monitoring literacy.

**Model answer** — It asks the `EnvironmentRepository` for application `app` on the
`default` profile by default, and can be extended with named repositories and profiles [S10].
It can be disabled with `spring.cloud.config.server.health.enabled=false`, and the down
status is configurable [S10]. If `accept-empty=false` and the check returns no data, the
indicator reports down unless `health.accept-empty=true` [S10]. So the endpoint answers
"can I resolve configuration", not "is my HTTP port open".

**Follow-up they will ask** — Would you put it in a readiness probe?

**Red flags** — "It pings the Git URL."

**Rubric** — weak: vague. solid: repository probe. strong: adds accept-empty interaction and
the probe-design judgement.

## Senior / Design

### Q19. Design configuration for 40 services, three runtimes, two clusters, with an audit requirement.  [senior]

**What the interviewer is testing** — Whether you can choose a plane and defend it.

**Model answer** — A config server fits because the estate is multi-runtime: one HTTP
contract serves Spring and non-Spring clients [S1][S11]. Use Git as the backend so every
value has review and a label for rollback [S4], and layer Vault for secrets rather than
encrypting everything [S5]. Security is a first-class part: TLS, authentication, and a
per-application authorization policy because the default lets any authenticated caller read
anything [S7]. For startup, Java services omit `optional:` and enable retry; non-Spring
services fetch at boot with a hard failure and a last-known-good cache (analysis). Refresh
goes webhook → `/monitor` → Bus, with a manual refresh runbook if the broker is down [S9].

**Follow-up they will ask** — What is your blast radius if the Git host dies?

**Red flags** — Listing features without an availability or security model.

**Rubric** — weak: picks a product. solid: plane plus backend. strong: adds authz, startup
policy, refresh path and failure domains.

### Q20. It is 3am and the Git host is down. What happens, and what do you do?  [senior]

**What the interviewer is testing** — Operational understanding of the local copy.

**Model answer** — If the server already cloned, it keeps serving from the local working
copy, so clients get valid but potentially stale configuration [S4]. Fetch attempts fail
silently while `refreshRate` is positive; when Git returns, the next fetch catches up
without a restart [S4]. The dangerous case is a server that restarted after the outage with
lazy cloning: with no local copy, the first request errors and clients that fail fast do not
start [S4][S2]. So the runbook is: check whether a working copy exists, keep servers alive
during a Git outage, and treat "restart the config server" as a risk during that window.

**Follow-up they will ask** — How would you have detected it earlier?

**Red flags** — "Nothing happens, it's stateless."

**Rubric** — weak: guesses. solid: local copy keeps serving. strong: adds the cold-start
trap, client fail-fast consequence and runbook.

### Q21. How do you stop one service from reading another service's secrets?  [senior]

**What the interviewer is testing** — Security defaults.

**Model answer** — You cannot rely on the default: any authenticated client can request any
`{application}` path [S7]. Add an authorization rule in the server's `SecurityFilterChain`
that compares the requested `{application}` with the authenticated principal, as the
documentation's example does [S7]. Alternatively move secrets to Vault with per-service
policies, so a token scoped to one path cannot read another [S5]. Encrypting values with
`{cipher}` does not solve this: the server decrypts before authorizing nothing [S8]. Treat
the config server as a data-plane API with per-tenant authorization, not a trusted internal
service.

**Follow-up they will ask** — What about the actuator endpoints on the server?

**Red flags** — "It's internal, so it's fine."

**Rubric** — weak: encryption. solid: per-app policy. strong: adds Vault scoping and the
actuator surface.

### Q22. When would you not use a config server?  [senior]

**What the interviewer is testing** — Judgement and humility about tooling.

**Model answer** — A single-runtime, single-cluster Kubernetes estate usually does better
with ConfigMaps and Secrets: no extra service, native to the platform [S15]. ConfigMaps
propagate to volume mounts with delay but not to environment variables, which need a pod
restart, and they cap at 1 MiB [S15]. If every change can ship with a deployment, a config
server adds a failure domain without adding capability (analysis). The config server wins
when you have multiple runtimes or clusters and need one versioned contract [S1][S11].

**Follow-up they will ask** — What would change your mind later?

**Red flags** — "Always use a config server."

**Rubric** — weak: no answer. solid: ConfigMaps case. strong: names propagation, size limit
and the multi-runtime criterion.

### Q23. How do you promote configuration between environments and roll it back?  [senior]

**What the interviewer is testing** — Release engineering with config.

**Model answer** — Profiles express environment differences, with the last profile in a
comma list winning [S3]. Labels pin a version: request a tag or commit per release and roll
back by requesting the previous one [S4]. The branch-per-environment approach also works but
turns promotion into a merge, which some teams prefer for review (analysis). Whatever you
choose, the client's label must be set per deployment, not left to the server default [S2].
And refresh, not redeploy, is the mechanism for applying a change in place [S12].

**Follow-up they will ask** — How do you avoid drift between environments?

**Red flags** — Only profiles, no versioning.

**Rubric** — weak: profiles only. solid: profiles plus labels. strong: adds promotion
mechanics, client label pinning and refresh.

### Q24. Git, JDBC, Vault or composite — how do you choose?  [senior]

**What the interviewer is testing** — Backend trade-offs.

**Model answer** — Git for review and history, which most estates want for non-secret
configuration [S4]. JDBC when the database is already the system of record and edits must be
transactional; the schema is a fixed `PROPERTIES` table with a `master` default label [S6].
Vault when secrets need leases, audit and rotation, remembering KV v2 needs an explicit flag
and a token path [S5]. Composite when those concerns have different owners, at the cost of
ordering and harder debugging [S5]. The client contract does not change either way, so this
is an ownership decision, not a client one [S3].

**Follow-up they will ask** — Which would you avoid putting secrets in?

**Red flags** — Picking by familiarity alone.

**Rubric** — weak: names one. solid: matches backend to need. strong: adds default-label
differences, KV v2 trap and composite precedence.

## Behavioural

### Q25. Tell me about a configuration incident you owned.  [behavioural]

**What the interviewer is testing** — Whether you debug systems or blame people.

**Model answer** — Use a real incident with a config-shaped cause: an `optional:` import
masking a missing server, a profile precedence surprise, or a refresh that never reached
pods [S2][S12]. Structure it as: what users saw, what the telemetry said, which coordinate
or mechanism was wrong, and the one change that prevented recurrence. Name the trade-off you
accepted — for example, turning a silent degrade into a fail-fast startup, and the resulting
deploy coupling [S2]. Finish with what you would still do differently (analysis).

**Follow-up they will ask** — What did you change in the runbook?

**Red flags** — An incident with no verification step.

**Rubric** — weak: vague story. solid: clear cause and fix. strong: adds trade-off, detection
change and prevention.

### Q26. How do you get teams to adopt a configuration standard?  [behavioural]

**What the interviewer is testing** — Influence without authority.

**Model answer** — Start with the failure the standard prevents: cross-service reads, silent
defaults, or refresh that never happens [S7][S2][S12]. Make the right thing the easy thing —
a repository template, a client snippet, and a pipeline that validates coordinates before
merge (analysis). Publish the conventions as a decision record, not a wiki page, so the
trade-offs are reviewable [S4]. Then measure adoption by checking services whose imports
lack fail-fast behaviour, rather than by counting documents.

**Follow-up they will ask** — How do you handle a team that refuses?

**Red flags** — "I wrote the standard and told them."

**Rubric** — weak: docs only. solid: enablement plus validation. strong: adds measurement,
decision records and negotiation of the trade-off.
