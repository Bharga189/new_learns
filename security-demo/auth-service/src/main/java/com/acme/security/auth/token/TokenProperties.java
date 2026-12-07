package com.acme.security.auth.token;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * Everything the demo issuer needs. In production these values come from the identity
 * provider's client registration, not from a YAML file in the codebase.
 *
 * @param issuer      the {@code iss} claim; every resource server validates it
 * @param secret      the HS256 signing key, at least 32 bytes, supplied through {@code AUTH_TOKEN_SECRET}
 * @param ttlSeconds  lifetime of an issued access token
 * @param audiences   audiences this issuer is allowed to mint tokens for
 */
@ConfigurationProperties("auth.token")
public record TokenProperties(String issuer, String secret, long ttlSeconds, List<String> audiences) {
}
