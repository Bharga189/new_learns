package com.acme.insurance.serviceauth;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * A shared HS256 secret stands in for an authorization server: every service can
 * both mint a token for a downstream service and validate the tokens it receives.
 *
 * <p>In a real deployment the minting half moves to an IdP (client credentials
 * grant) and services keep only the validating half — the application code that
 * sends and checks the token does not change.</p>
 *
 * @param secret   signing key, at least 32 bytes, shared by the services
 * @param issuer   {@code iss} claim every service expects
 * @param tokenTtl how long a minted token stays valid
 */
@ConfigurationProperties(prefix = "service-auth")
public record ServiceAuthProperties(String secret, String issuer, Duration tokenTtl) {

    public static final Duration DEFAULT_TTL = Duration.ofMinutes(5);

    public ServiceAuthProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException(
                    "service-auth.secret must be at least 32 bytes for HS256 (property SERVICE_AUTH_SECRET)");
        }
        issuer = issuer == null || issuer.isBlank() ? "https://auth.acme.example" : issuer;
        tokenTtl = tokenTtl == null ? DEFAULT_TTL : tokenTtl;
    }
}
