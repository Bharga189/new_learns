# The role of a configuration server

A configuration server is a service that answers one question for every other service:
*what configuration applies to me, in this environment, at this version?* Spring Cloud
Config answers it over HTTP from a pluggable backend, with Git as the default [S1][S4].

## What you will be able to do

- Explain what the Config Server does and what it does not do, in one sentence each.
- Start a server against a local Git repository and read its JSON response.
- Decide whether a given estate needs a config server or a platform-native alternative.

> **Why this exists** — Without a central service, "which value is production actually
> using" is answered by reading deployment manifests, Helm values, environment variables
> and image tags across repositories. A config server makes that answer a single HTTP
> request with a version attached [S1][S11].

## What it is

Spring Cloud Config provides server- and client-side support for externalized
configuration in a distributed system, with one place to manage external properties across
environments [S11]. The server exposes an HTTP resource-based API returning name-value
pairs or equivalent YAML [S1]. The concepts map onto Spring's `Environment` and
`PropertySource` abstractions, so they fit Spring applications closely, while the HTTP
contract can serve any runtime [S11].

It is not a secrets manager, a service registry, or a dynamic feature-flag service. It
serves configuration; Vault-backed storage extends it into secrets [S5], and refresh makes
a subset of values dynamic [S12].

## Worked example

```bash
mkdir -p ~/config-repo && cd ~/config-repo && git init -q
printf 'feature.flag: off\n' > application.yml
git add -A && git commit -qm "initial config"

# server (spring-cloud-config-server on the classpath)
java -jar config-server.jar \
  --spring.cloud.config.server.git.uri=file://$HOME/config-repo \
  --server.port=8888

curl -s localhost:8888/application/default
```

Output (trimmed, your paths will differ):

```json
{"name":"application","profiles":["default"],"label":null,
 "propertySources":[{"name":"file:///home/me/config-repo/application.yml",
                     "source":{"feature.flag":"off"}}]}
```

`propertySources` is ordered: the first entry wins. That ordering is the whole product in
one field [S3].

## Trade-offs

| Choice | Gain | Cost |
|---|---|---|
| Central config server | One contract, versioned values, labels for rollback [S1][S4] | A service on the startup path of everything |
| Kubernetes ConfigMaps | Nothing new to operate; declarative [S15] | Per-cluster, 1 MiB cap, env-var changes need a restart [S15] |
| Values baked into the image | Immutable, simple | A config change is a rebuild and redeploy (analysis) |
| Environment variables only | Platform-native | No history, no labels, no review trail (analysis) |

## Common mistakes

1. **Treating `file:` as a production backend.** The docs describe the local filesystem as
   testing-only and recommend a real Git host in production [S1].
2. **Storing binaries in the config repository.** The first clone becomes slow and the
   server can hit out-of-memory errors [S1].
3. **Assuming the client is Spring-only.** The *protocol* is portable, but
   `spring.config.import` and refresh are client features of the Spring client [S2][S11].

## Focus points

- The server is an HTTP view over an `EnvironmentRepository`; the backend is replaceable
  [S3].
- Git is the default because it gives labelled versions and existing tooling [S4].
- The API returns ordered property sources, not a flat map [S3].
- Port 8888 is a convention set by `spring.config.name=configserver` [S1].

## References

- [S1] Spring Cloud Config Server — https://docs.spring.io/spring-cloud-config/reference/server.html
- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S11] Spring Cloud Config project page — https://spring.io/projects/spring-cloud-config
- [S15] ConfigMaps (Kubernetes) — https://kubernetes.io/docs/concepts/configuration/configmap/
