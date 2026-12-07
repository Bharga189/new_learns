package com.acme.security.gateway.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The gateway checks a token the same way the service does: signature, expiry,
 * issuer and audience. It still forwards the token rather than replacing it, so
 * the service repeats those checks on the request that actually reaches it.
 *
 * @param issuer   the only accepted {@code iss}
 * @param audience the {@code aud} this edge accepts — here, claims-service's
 * @param secret   the verification key, supplied through {@code GATEWAY_TOKEN_SECRET}
 */
@ConfigurationProperties("app.security")
public record JwtProperties(String issuer, String audience, String secret) {
}
