package com.acme.security.auth.api;

import com.acme.security.auth.token.DemoAccounts;
import com.acme.security.auth.token.TokenIssuer;
import com.acme.security.auth.token.TokenProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * The two token endpoints a service platform needs: a user login and a client-credentials
 * token for machine callers. Both return the same kind of signed JWT.
 */
@RestController
@RequestMapping("/api")
class TokenController {

    private final DemoAccounts accounts;
    private final TokenIssuer issuer;
    private final TokenProperties properties;
    private final PasswordEncoder encoder;

    TokenController(DemoAccounts accounts, TokenIssuer issuer, TokenProperties properties, PasswordEncoder encoder) {
        this.accounts = accounts;
        this.issuer = issuer;
        this.properties = properties;
        this.encoder = encoder;
    }

    record LoginRequest(String username, String password, String audience) {
    }

    record ServiceTokenRequest(String clientId, String clientSecret, String audience) {
    }

    record TokenResponse(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("token_type") String tokenType,
            @JsonProperty("expires_in") long expiresIn,
            List<String> roles) {
    }

    @PostMapping("/login")
    TokenResponse login(@RequestBody LoginRequest request) {
        String audience = audience(request.audience());
        DemoAccounts.Account account = accounts
                .authenticate(request.username(), request.password(), encoder)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "invalid credentials"));

        String token = issuer.issue(account.username(), account.roles(), account.scopes(),
                account.region(), audience);
        return new TokenResponse(token, "Bearer", properties.ttlSeconds(), account.roles());
    }

    @PostMapping("/service-token")
    TokenResponse serviceToken(@RequestBody ServiceTokenRequest request) {
        String audience = audience(request.audience());
        DemoAccounts.Client client = accounts
                .authenticateClient(request.clientId(), request.clientSecret(), encoder)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "invalid client"));

        // Machine callers get the SERVICE role, never a human role, plus only the scopes
        // registered for that client.
        String token = issuer.issue(client.clientId(), List.of("SERVICE"), client.scopes(), null, audience);
        return new TokenResponse(token, "Bearer", properties.ttlSeconds(), List.of("SERVICE"));
    }

    private String audience(String requested) {
        String audience = requested == null || requested.isBlank() ? "claims-service" : requested;
        if (!properties.audiences().contains(audience)) {
            // An issuer that mints any audience on request defeats audience checking:
            // a token for one service becomes a token for every service.
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "unsupported audience: " + audience);
        }
        return audience;
    }
}
