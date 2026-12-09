# Backends beyond Git: JDBC, Vault, composite

The client contract never changes when the backend does. What changes is the security model,
the failure model, and who can edit configuration [S3][S6][S5].

## What you will be able to do

- Serve configuration from a relational table with the JDBC backend.
- Serve secrets from Vault, including KV v2 and multiple property sources.
- Combine backends with a composite repository and explain precedence.

> **Why this exists** — Not every organisation can gate configuration on Git review, and
> almost none wants database passwords in a repository. The pluggable
> `EnvironmentRepository` lets the server sit in front of the store you already trust [S3].

## JDBC

Add `spring-boot-starter-data-jdbc`, activate the `jdbc` profile (or declare a
`JdbcEnvironmentRepository` bean) and create a `PROPERTIES` table with `APPLICATION`,
`PROFILE`, `LABEL`, `KEY`, `VALUE` — all strings [S6]. The default label is `master`, which
differs from the Git backend's `main` [S6][S4].

```sql
CREATE TABLE PROPERTIES (
  APPLICATION varchar(128), PROFILE varchar(32), LABEL varchar(64),
  KEY varchar(128), VALUE varchar(512));
INSERT INTO PROPERTIES VALUES ('orders','prod','master','feature.flag','on');
```

## Vault

Run the server with `spring.profiles.active=vault`. Defaults: host `127.0.0.1`, port `8200`,
backend `secret`, key `application` [S5]. Clients normally pass `X-Config-Token`; server-side
authentication needs `spring-vault-core` on the classpath [S5]. KV v2 requires
`spring.cloud.config.server.vault.kv-version=2` because the API path changes to include
`data/` and the payload is wrapped [S5].

```bash
vault kv put secret/application foo=bar
vault kv put secret/orders db.password=secret

curl -s -H "X-Config-Token: $VAULT_TOKEN" localhost:8888/orders/default \
  | jq -r '.propertySources[].name'
# vault:orders, vault:application
```

Multiple paths (`secret/orders,prod`, `secret/orders`, `secret/application,prod`,
`secret/application`) are merged with the first taking priority [S5].

## Composite

```yaml
spring:
  cloud:
    config:
      server:
        composite:
          - type: jdbc
          - type: vault
            kvVersion: 2
```

Composite order is precedence order. Vault sources with the same key can overwrite each
other unless `fullKeyPath=true`, which names property sources by full backend path [S5].

## Trade-offs

| Backend | Review trail | Failure isolation | Operational load |
|---|---|---|---|
| Git | Native, via pull requests [S4] | Good: local working copy [S4] | Low |
| JDBC | Whatever your DBA process is [S6] | Database availability | Medium |
| Vault | Audit log [S5] | Vault becomes critical | High |
| Composite | Depends on each backend | Worst of the set (analysis) | High |

## Common mistakes

1. **Forgetting the `jdbc` profile**, leaving the Git backend active and wondering why your
   table is ignored [S6].
2. **Using KV v1 defaults against a v2 mount** and getting empty or malformed results [S5].
3. **Storing the Vault token in the config repository**, which defeats the purpose of the
   backend [S5].

## Focus points

- Backend choice is invisible to clients; coordinates stay the same [S3].
- JDBC's default label is `master`; Git's default is `main` with a `master` fallback [S6][S4].
- Vault needs a token per request or server-side auth plus `spring-vault-core` [S5].
- Composite precedence is list order; `fullKeyPath` prevents silent overwrites [S5].

## References

- [S3] Environment Repository — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository.html
- [S4] Git Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/git-backend.html
- [S5] Vault Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html
- [S6] JDBC Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/jdbc-backend.html
