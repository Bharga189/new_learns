# Repository layout and multiple repositories

A config server is only as good as its repository layout. This page covers search paths,
URI placeholders, pattern-based multi-repository routing, and the checkout behaviour that
decides when a bad URI is discovered [S4].

## What you will be able to do

- Lay out a repository so services and teams do not collide.
- Route applications to different repositories with `repos` patterns and `search-paths`.
- Choose `cloneOnStart` per repository with a clear rationale.

> **Why this exists** — The default single-repository layout works until a second team needs
> to change configuration without review from the first. Patterns give ownership boundaries
> inside one server [S4].

## Layout mechanics

- `search-paths` adds sub-directories; `{application}` and `{profile}` placeholders are
  allowed, and wildcards work with placeholders [S4].
- `repos` maps one or more patterns to a repository; a pattern without a profile matcher
  automatically gets `/*` appended [S4].
- `git.uri` placeholders can build a one-repository-per-application scheme [S4].
- `cloneOnStart` clones a given repository before the server accepts requests, surfacing a
  misconfigured URI at startup instead of on first use [S4].
- `force-pull` discards local modifications and resets the working copy on each fetch; the
  default is `false` [S4].

## Worked example

```yaml
spring:
  cloud:
    config:
      server:
        git:
          uri: https://git.example.com/platform/config-repo.git
          search-paths: '{application}'
          repos:
            billing:
              pattern: billing*
              uri: https://git.example.com/billing/config-repo.git
              clone-on-start: true
```

```bash
curl -s localhost:8888/billing-api/prod | jq -r '.propertySources[].name'
curl -s localhost:8888/orders/prod       | jq -r '.propertySources[].name'
```

Expected: the first request's sources come from the billing repository, the second from the
platform repository. The `billing*` pattern matched before the default repository was
consulted [S4].

## Trade-offs

| Layout | Isolation | Operational cost |
|---|---|---|
| Single repository | None; everyone reviews everything | Lowest |
| Repository per team | Team-level blast radius [S4] | Pattern maintenance, possible overlap |
| Repository per application | Smallest blast radius | Many repositories, duplicated defaults |
| Placeholder-generated URIs | Per-app ownership without config duplication | URI templating must be tested [S4] |

## Common mistakes

1. **Overlapping patterns.** `billing` and `billing-api` both matching sends requests to one
   repository by definition order, not by intent; test each pattern explicitly.
2. **Assuming `cloneOnStart` is global.** It is set per repository definition [S4].
3. **Leaving `force-pull` off with a shared filesystem repository.** Local drift can prevent
   updates; the docs describe force-pull as the remedy [S4].

## Focus points

- Patterns are matched against `{application}` and `{profile}` together [S4].
- Search paths accept placeholders and wildcards; the top level is always searched [S4].
- `refreshRate` in seconds controls fetch cadence, not file discovery [S4].
- A lazy clone means an unreachable Git host may not fail the server at startup [S4].

## References

- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
