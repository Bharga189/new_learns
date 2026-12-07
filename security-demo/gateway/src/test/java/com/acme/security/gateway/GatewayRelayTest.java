package com.acme.security.gateway;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.reactive.server.WebTestClient;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Starts the gateway against a stand-in for claims-service and asserts the two
 * things that matter: a request without a usable token never reaches the
 * downstream, and a request with one arrives there carrying the caller's own
 * token.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class GatewayRelayTest {

    private static final String SECRET = "dev-only-change-me-0123456789abcdef0123456789abcdef";
    private static final String ISSUER = "https://auth.acme.example/realms/insurance";

    private static final List<String> DOWNSTREAM_AUTHORIZATION = new CopyOnWriteArrayList<>();
    private static final List<String> DOWNSTREAM_PATHS = new CopyOnWriteArrayList<>();
    private static final HttpServer DOWNSTREAM = startDownstream();

    @LocalServerPort
    private int port;

    private WebTestClient client;

    /**
     * The route in {@code application.yml} targets {@code ${CLAIMS_URL}}, so pointing the
     * placeholder at the stand-in keeps the real route definition under test.
     */
    @DynamicPropertySource
    static void downstreamUrl(DynamicPropertyRegistry registry) {
        registry.add("CLAIMS_URL", () -> "http://localhost:" + DOWNSTREAM.getAddress().getPort());
    }

    @BeforeEach
    void setUp() {
        DOWNSTREAM_AUTHORIZATION.clear();
        DOWNSTREAM_PATHS.clear();
        this.client = WebTestClient.bindToServer()
                .baseUrl("http://localhost:" + port)
                // the gateway streams the downstream body; a timeout keeps a hang honest
                .responseTimeout(java.time.Duration.ofSeconds(10))
                .build();
    }

    @Test
    void relaysTheCallersTokenToClaimsService() {
        String token = tokenFor("claims-service");

        client.get().uri("/api/coverages")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus().isOk()
                .expectBody().json("[]");

        assertThat(DOWNSTREAM_PATHS).containsExactly("/api/coverages");
        assertThat(DOWNSTREAM_AUTHORIZATION).containsExactly("Bearer " + token);
    }

    @Test
    void anonymousRequestIsRejectedBeforeItIsRouted() {
        client.get().uri("/api/coverages")
                .exchange()
                .expectStatus().isUnauthorized();

        assertThat(DOWNSTREAM_PATHS).isEmpty();
    }

    @Test
    void tokenIssuedForAnotherServiceIsRejected() {
        String token = tokenFor("spring-modulith-demo");

        client.get().uri("/api/coverages")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                .exchange()
                .expectStatus().isUnauthorized();

        assertThat(DOWNSTREAM_PATHS).isEmpty();
    }

    @Test
    void internalApiIsNotExposedByTheGateway() {
        client.get().uri("/internal/coverages/11111111-1111-1111-1111-111111111111/eligibility")
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + tokenFor("claims-service"))
                .exchange()
                .expectStatus().isNotFound();

        assertThat(DOWNSTREAM_PATHS).isEmpty();
    }

    /** A token shaped like the one auth-service mints. */
    private static String tokenFor(String audience) {
        JwtEncoder encoder = new NimbusJwtEncoder(
                new ImmutableSecret<>(SECRET.getBytes(StandardCharsets.UTF_8)));
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject("adjuster")
                .audience(List.of(audience))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(300))
                .claim("roles", List.of("CLAIMS_ADJUSTER"))
                .claim("scope", List.of("claims.approve"))
                .claim("region", "EU")
                .build();
        return encoder.encode(JwtEncoderParameters.from(
                JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
    }

    private static HttpServer startDownstream() {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
            server.createContext("/", exchange -> {
                DOWNSTREAM_PATHS.add(exchange.getRequestURI().getPath());
                DOWNSTREAM_AUTHORIZATION.add(
                        exchange.getRequestHeaders().getFirst(HttpHeaders.AUTHORIZATION));
                byte[] body = "[]".getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().add("Content-Type", "application/json");
                exchange.sendResponseHeaders(200, body.length);
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(body);
                }
            });
            server.start();
            return server;
        } catch (IOException e) {
            throw new IllegalStateException("could not start the stand-in claims-service", e);
        }
    }
}
