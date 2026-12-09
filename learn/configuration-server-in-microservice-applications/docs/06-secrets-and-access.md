# Secrets and access control

A config server concentrates every service's configuration — including, if you let it,
credentials. This page covers encryption at rest, the server endpoints that encrypt and
decrypt, and the authorization gap that exists by default [S8][S7].

## What you will be able to do

- Store `{cipher}` values and have the server decrypt them transparently.
- Predict what a client sees when decryption fails.
- Secure the server and restrict which application a client may read.

> **Why this exists** — Putting database passwords in Git is unacceptable; putting them in a
> config server unencrypted moves the problem, not removes it. The `{cipher}` mechanism lets
> the repository hold only cipher text while clients still receive plaintext [S8].

## Encryption at rest

Values prefixed with `{cipher}` are decrypted before the response leaves the server; if
decryption fails, the value is removed and an `invalid.<key>` entry with `<n/a>` is returned
instead [S8]. In `.properties` files the value must not be quoted, or it will not be
decrypted [S8].

`/encrypt` and `/decrypt` exist for operators and are expected to be secured [S8]. By
default all encryptions use one key; per-application keys require a `TextEncryptorLocator`
bean [S8].

## Authorization

Basic auth via `spring-boot-starter-security` defaults to user `user` with a random
password, which the documentation calls impractical and tells you to replace [S7]. OAuth2
resource-server support validates JWT bearer tokens, and the client does not obtain tokens
by itself [S7].

The important default: **any authenticated caller may request any application's
configuration**. Isolation needs a custom policy comparing the `{application}` path segment
with the authenticated principal [S7].

Version note: Spring Cloud Config 5.1.0 fixes CVE-2026-59435, where backend Git and SVN
credentials could leak through property source names — if you run an older line, treat
returned source names as potentially sensitive [S16].

## Worked example

```bash
curl -s localhost:8888/encrypt -d 'correct-horse-battery'
# 682bc583f4641835fa2db009355293665d2647dade3375c0ee201de2a49f7bda

printf 'db.password: {cipher}682bc583f4641835fa2db009355293665d2647dade3375c0ee201de2a49f7bda\n' \
  >> ~/config-repo/orders-prod.yml
git -C ~/config-repo commit -qam "encrypted password"

curl -s localhost:8888/orders-prod/default | jq -r '.propertySources[0].source["db.password"]'
# correct-horse-battery
```

Start a second server with a different key and the same request returns
`invalid.db.password` instead — that is the documented failure shape, not a 500 [S8].

## Trade-offs

| Approach | Where the secret lives | Rotation |
|---|---|---|
| `{cipher}` in Git | Encrypted in the repository [S8] | Re-encrypt and commit |
| Vault backend | Vault, referenced by path [S5] | Vault handles lifecycle |
| Platform secret objects | Cluster/cloud secret store [S15] | Platform rotation, restart needed for env vars [S15] |
| Plain values in Git | Everywhere, forever | Effectively impossible |

## Common mistakes

1. **Quoting `{cipher}` values in `.properties`.** Decryption does not happen [S8].
2. **Exposing `/encrypt` and `/decrypt` to the client network.** They are operator endpoints
   and must be secured [S8].
3. **Assuming authentication implies authorization.** The default permits cross-application
   reads [S7].

## Focus points

- Decryption is server-side; clients never see cipher text [S8].
- Failed decryption produces `invalid.<key> = <n/a>`, by design [S8].
- Per-application keys need a custom `TextEncryptorLocator` [S8].
- Restrict `{application}` per principal, or accept cross-service reads [S7].

## References

- [S5] Vault Backend — https://docs.spring.io/spring-cloud-config/reference/server/environment-repository/vault-backend.html
- [S7] Security — https://docs.spring.io/spring-cloud-config/reference/server/security.html
- [S8] Encryption and Decryption — https://docs.spring.io/spring-cloud-config/reference/server/encryption-and-decryption.html
- [S16] Spring Cloud 2026.0.0 release announcement — https://spring.io/blog/2026/11/20/spring-cloud-2026-0-0-has-been-released
- [S15] ConfigMaps (Kubernetes) — https://kubernetes.io/docs/concepts/configuration/configmap/
