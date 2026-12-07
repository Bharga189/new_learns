package com.acme.security.auth.token;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;

/**
 * Mints the access token. This is the only class in the system that can sign one, and in
 * a real deployment it would not exist at all: Keycloak, Entra ID or Auth0 plays this role.
 */
@Component
public class TokenIssuer {

    private final JwtEncoder encoder;
    private final TokenProperties properties;

    public TokenIssuer(JwtEncoder encoder, TokenProperties properties) {
        this.encoder = encoder;
        this.properties = properties;
    }

    public String issue(String subject, List<String> roles, List<String> scopes, String region, String audience) {
        Instant now = Instant.now();

        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(properties.issuer())
                .subject(subject)
                .audience(List.of(audience))
                .issuedAt(now)
                .expiresAt(now.plusSeconds(properties.ttlSeconds()))
                // Roles are what the person is; scopes are what this token may do.
                // Both travel inside the signed token, so a service can decide locally.
                .claim("roles", roles)
                .claim("scope", String.join(" ", scopes));

        if (region != null) {
            // A custom claim used for record-level authorization ("only your region").
            claims.claim("region", region);
        }

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }
}
