# The three coordinates: application, profile, label

Every request to a config server is a triple. The server resolves that triple into an
ordered list of property sources, using the same precedence rules as a Spring Boot
application [S3].

## What you will be able to do

- Predict which files a request will load before running it.
- Use profiles for environment differences and labels for version rollback.
- Spot the failure modes that come from the client's and server's different default labels.

> **Why this exists** — Configuration bugs are usually precedence bugs. A value exists in
> three files, the wrong one wins, and no code changed. Making the coordinate system
> explicit turns that into a checkable question [S3].

## What the coordinates mean

| Coordinate | Source on the client | Backend meaning |
|---|---|---|
| `{application}` | `spring.application.name` | File basename / application column [S3][S6] |
| `{profile}` | `spring.profiles.active`, comma-separated | Profile suffix, last wins [S3] |
| `{label}` | `spring.cloud.config.label` (default documented as `master`) | Git branch, tag or commit [S2][S4] |

The Git backend's own default label is `main`, falling back to `master` if `main` does not
exist [S4]. The client documents `master` as its default [S2]. That difference is worth
knowing before you pin labels per environment.

## Worked example

```bash
cd ~/config-repo
printf 'greeting: hello everyone\n'       > application.yml
printf 'greeting: hello orders\n'         > orders.yml
printf 'greeting: hello orders in prod\n' > orders-prod.yml
git add -A && git commit -qm "three layers"

curl -s localhost:8888/orders/prod | jq -r '.propertySources[].name'
```

```text
file:///home/me/config-repo/orders-prod.yml
file:///home/me/config-repo/orders.yml
file:///home/me/config-repo/application.yml
```

The first file wins for any key it defines. Comma-separated profiles follow the same rule:
in `/orders/dev,prod`, `prod` beats `dev` [S3].

## Trade-offs

| Layout | When it works | Risk |
|---|---|---|
| Per-service files + shared `application.yml` | Most estates | A shared default change hits every service at once [S3] |
| One profile file per environment | Small, stable environment set | File count grows with each environment (analysis) |
| Labels for environments | Need rollback per release | Labels are backend-specific; not every backend uses them [S4][S5] |
| Profiles for everything | No Git branching model | Cannot represent "same profile, older version" [S4] |

## Common mistakes

1. **Naming a service `application-<something>`.** The `application-` prefix collides with
   the reserved shared name and breaks resolution [S2].
2. **Putting `spring.main.*` in the remote repository.** Those properties are used during
   application initialisation and are ignored from a remote source [S3].
3. **Assuming a missing application is an error.** By default the server returns an empty
   environment; set `spring.cloud.config.server.accept-empty=false` to get a 404 [S3].

## Focus points

- Profile precedence is Spring Boot's: active beats default, last profile wins [S3].
- Label means *version*, profile means *file set*; they are not interchangeable [S2][S4].
- A label containing `/` must be encoded as `(_)` in the URL [S4].
- Remote `spring.main.*` is silently useless — a classic debugging trap [S3].

## References

- [S2] Spring Cloud Config Client — https://docs.spring.io/spring-cloud-config/reference/client.html
- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S6] JDBC Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html
