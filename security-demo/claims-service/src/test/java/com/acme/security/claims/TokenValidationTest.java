package com.acme.security.claims;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.acme.security.claims.security.JwtProperties;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

/**
 * The tests above use {@code jwt()} and therefore bypass the decoder. These ones exercise the
 * real thing: signature, expiry, issuer and audience, with tokens signed by the demo issuer.
 */
@SpringBootTest
class TokenValidationTest {

    @Autowired
    JwtDecoder decoder;

    @Autowired
    JwtProperties properties;

    @Test
    void acceptsATokenWithTheRightAudienceAndIssuer() {
        assertThat(decoder.decode(token("claims-service", properties.issuer(), Instant.now().plusSeconds(60))))
                .isNotNull();
    }

    @Test
    void rejectsATokenMintedForAnotherService() {
        String token = token("billing-service", properties.issuer(), Instant.now().plusSeconds(60));

        assertThrows(JwtException.class, () -> decoder.decode(token));
    }

    @Test
    void rejectsATokenFromAnotherIssuer() {
        String token = token("claims-service", "https://evil.example/realms/insurance",
                Instant.now().plusSeconds(60));

        assertThrows(JwtException.class, () -> decoder.decode(token));
    }

    @Test
    void rejectsAnExpiredToken() {
        // Validators tolerate 60 seconds of clock skew, so "expired 5 seconds ago" still passes.
        // Expire well past the skew to prove the check is actually wired up.
        String token = token("claims-service", properties.issuer(), Instant.now().minusSeconds(120));

        assertThrows(JwtException.class, () -> decoder.decode(token));
    }

    @Test
    void rejectsATokenSignedWithAnotherKey() {
        JwtEncoder attacker = new NimbusJwtEncoder(new ImmutableSecret<>(
                new SecretKeySpec("a-different-secret-0123456789abcdefghij".getBytes(StandardCharsets.UTF_8),
                        "HmacSHA256")));
        String forged = attacker.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(),
                claims("claims-service", properties.issuer(), Instant.now().plusSeconds(60)))).getTokenValue();

        assertThrows(JwtException.class, () -> decoder.decode(forged));
    }

    private String token(String audience, String issuer, Instant expiresAt) {
        JwtEncoder encoder = new NimbusJwtEncoder(new ImmutableSecret<>(
                new SecretKeySpec(properties.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256")));
        return encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(),
                claims(audience, issuer, expiresAt))).getTokenValue();
    }

    private static JwtClaimsSet claims(String audience, String issuer, Instant expiresAt) {
        return JwtClaimsSet.builder()
                .issuer(issuer)
                .subject("adjuster")
                .audience(List.of(audience))
                .issuedAt(expiresAt.minusSeconds(3600))
                .expiresAt(expiresAt)
                .claim("roles", List.of("CLAIMS_ADJUSTER"))
                .claim("scope", "claims.read")
                .claim("region", "EU")
                .build();
    }
}
