package com.acme.insurance.serviceauth;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class ServiceTokenMinterTest {

    private static final String SECRET = "test-only-secret-0123456789abcdef0123456789abcdef";
    private static final String ISSUER = "https://auth.acme.example/saga-demo";
    private static final ServiceAuthProperties PROPERTIES =
            new ServiceAuthProperties(SECRET, ISSUER, Duration.ofMinutes(5));

    @Test
    void tokenCarriesCallerAudienceAndScope() {
        ServiceTokenMinter minter = new ServiceTokenMinter(PROPERTIES, "policy-service", Clock.systemUTC());

        Jwt jwt = decoder().decode(minter.tokenFor("billing-service"));

        assertThat(jwt.getSubject()).isEqualTo("policy-service");
        assertThat(jwt.getAudience()).containsExactly("billing-service");
        assertThat(jwt.getClaimAsString("scope")).isEqualTo(ServiceTokenMinter.SCOPE);
        assertThat(jwt.getIssuer().toString()).isEqualTo(ISSUER);
        assertThat(jwt.getExpiresAt()).isAfter(jwt.getIssuedAt());
    }

    @Test
    void tokenIsReusedUntilItIsCloseToExpiring() {
        Clock clock = Clock.fixed(Instant.parse("2026-01-01T10:00:00Z"), ZoneOffset.UTC);
        ServiceTokenMinter minter = new ServiceTokenMinter(PROPERTIES, "policy-service", clock);

        String first = minter.tokenFor("claims-service");
        String second = minter.tokenFor("claims-service");

        assertThat(second).isEqualTo(first);
    }

    @Test
    void authorizedClientSendsTheBearerToken() {
        ServiceTokenMinter minter = new ServiceTokenMinter(PROPERTIES, "policy-service", Clock.systemUTC());
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        RestClient client = minter.authorized(builder, "billing-service")
                .baseUrl("http://billing-service")
                .build();

        server.expect(requestTo("http://billing-service/internal/invoices"))
                .andExpect(header("Authorization", "Bearer " + minter.tokenFor("billing-service")))
                .andRespond(withSuccess());

        client.post().uri("/internal/invoices").retrieve().toBodilessEntity();

        server.verify();
    }

    @Test
    void audienceValidatorRejectsATokenMintedForAnotherService() {
        ServiceAudienceValidator validator = new ServiceAudienceValidator("billing-service");

        OAuth2TokenValidatorResult mismatch = validator.validate(jwtWithAudience("claims-service"));
        OAuth2TokenValidatorResult match = validator.validate(jwtWithAudience("billing-service"));

        assertThat(mismatch.hasErrors()).isTrue();
        assertThat(mismatch.getErrors())
                .extracting(error -> error.getDescription())
                .containsExactly("Token audience [claims-service] does not include billing-service");
        assertThat(match.hasErrors()).isFalse();
    }

    private static Jwt jwtWithAudience(String audience) {
        return Jwt.withTokenValue("token")
                .header("alg", "HS256")
                .audience(List.of(audience))
                .build();
    }

    private static JwtDecoder decoder() {
        return NimbusJwtDecoder
                .withSecretKey(new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }
}
