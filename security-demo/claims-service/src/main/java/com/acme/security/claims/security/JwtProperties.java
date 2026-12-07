package com.acme.security.claims.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * What this service needs to validate a token by itself. No call to the issuer happens on
 * the request path: the issuer's public material (here, the shared HS256 secret) is enough.
 *
 * @param issuer   the only accepted {@code iss}
 * @param audience the {@code aud} this service answers for
 * @param secret   the verification key, supplied through {@code CLAIMS_TOKEN_SECRET}
 */
@ConfigurationProperties("app.security")
public record JwtProperties(String issuer, String audience, String secret) {
}
