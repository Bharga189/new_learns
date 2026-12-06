package io.safeguard.insurance.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AuthService {
    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder encoder;
    private final long ttlSeconds;

    public AuthService(UserRepository users,
                       PasswordEncoder passwords,
                       JwtEncoder encoder,
                       @Value("${app.jwt.ttl-seconds:28800}") long ttlSeconds) {
        this.users = users;
        this.passwords = passwords;
        this.encoder = encoder;
        this.ttlSeconds = ttlSeconds;
    }

    public UserResponse login(String email, String password) {
        UserAccount user = users.findByEmailIgnoreCase(email.trim())
                .filter(candidate -> passwords.matches(password, candidate.passwordHash))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));

        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("safeguard-auth")
                .subject(user.id.toString())
                .claim("email", user.email)
                .claim("name", user.name)
                .claim("role", user.role.name())
                .issuedAt(now)
                .expiresAt(now.plus(ttlSeconds, ChronoUnit.SECONDS))
                .build();

        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        String token = encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new UserResponse(user.id.toString(), user.name, user.email, user.role.name(), token);
    }

    public record UserResponse(String id, String name, String email, String role, String token) {
    }
}
