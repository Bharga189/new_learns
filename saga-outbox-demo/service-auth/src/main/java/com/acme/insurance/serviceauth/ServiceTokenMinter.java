package com.acme.insurance.serviceauth;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.http.client.ClientHttpRequestInterceptor;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.web.client.RestClient;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Mints the caller's own token and attaches it to outbound calls.
 *
 * <p>A service token says three things: <em>who is calling</em> ({@code sub}),
 * <em>who may accept it</em> ({@code aud}) and <em>what it is for</em>
 * ({@code scope}). The audience is the important one: a token minted for
 * {@code billing-service} is useless against {@code claims-service} even though
 * both services hold the same signing key, so a leaked downstream URL does not
 * turn into a leaked downstream credential.</p>
 *
 * <p>Tokens are cached per audience until shortly before they expire, so the
 * hot path is a map lookup rather than fresh signing work.</p>
 */
public final class ServiceTokenMinter {

    /** Scope every internal endpoint requires. */
    public static final String SCOPE = "saga.internal";

    /** Refresh this long before {@code exp} so an in-flight call never uses a stale token. */
    private static final Duration REFRESH_MARGIN = Duration.ofSeconds(30);

    private final JwtEncoder encoder;
    private final ServiceAuthProperties properties;
    private final String clientId;
    private final Clock clock;
    private final Map<String, IssuedToken> cache = new ConcurrentHashMap<>();

    public ServiceTokenMinter(ServiceAuthProperties properties, String clientId, Clock clock) {
        this(new NimbusJwtEncoder(new ImmutableSecret<>(
                properties.secret().getBytes(StandardCharsets.UTF_8))), properties, clientId, clock);
    }

    ServiceTokenMinter(JwtEncoder encoder, ServiceAuthProperties properties, String clientId, Clock clock) {
        this.encoder = encoder;
        this.properties = properties;
        this.clientId = clientId;
        this.clock = clock;
    }

    /** Returns a token for {@code audience}, reusing the cached one while it is fresh. */
    public String tokenFor(String audience) {
        Instant now = clock.instant();
        IssuedToken cached = cache.get(audience);
        if (cached != null && cached.expiresAt().isAfter(now.plus(REFRESH_MARGIN))) {
            return cached.token();
        }
        IssuedToken issued = mint(audience, now);
        cache.put(audience, issued);
        return issued.token();
    }

    private IssuedToken mint(String audience, Instant now) {
        Instant expiresAt = now.plus(properties.tokenTtl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(clientId)
                .audience(List.of(audience))
                .issuedAt(now)
                .expiresAt(expiresAt)
                .claim("scope", SCOPE)
                .id(UUID.randomUUID().toString())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new IssuedToken(token, expiresAt);
    }

    /**
     * Wraps a client so every request to {@code audience} carries a current
     * bearer token. An interceptor rather than a default header is what keeps a
     * long-lived client working across token expiry.
     */
    public RestClient.Builder authorized(RestClient.Builder builder, String audience) {
        return builder.clone().requestInterceptor(bearerInterceptor(audience));
    }

    public ClientHttpRequestInterceptor bearerInterceptor(String audience) {
        return (request, body, execution) -> {
            request.getHeaders().setBearerAuth(tokenFor(audience));
            return execution.execute(request, body);
        };
    }

    /** For callers that choose the audience per request, such as the HTTP fan-out. */
    public String bearerHeader(String audience) {
        return "Bearer " + tokenFor(audience);
    }

    private record IssuedToken(String token, Instant expiresAt) {
    }
}
