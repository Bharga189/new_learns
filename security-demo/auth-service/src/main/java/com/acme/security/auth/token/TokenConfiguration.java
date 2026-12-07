package com.acme.security.auth.token;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

@Configuration
class TokenConfiguration {

    @Bean
    JwtEncoder jwtEncoder(TokenProperties properties) {
        // Symmetric signing keeps the demo to one process and one secret. A real issuer
        // signs with an asymmetric key (RS256/ES256) so resource servers only need the
        // public half — they must never be able to mint tokens themselves.
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey(properties)));
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    static SecretKey secretKey(TokenProperties properties) {
        byte[] bytes = properties.secret().getBytes(StandardCharsets.UTF_8);
        if (bytes.length < 32) {
            throw new IllegalStateException(
                    "auth.token.secret must be at least 32 bytes for HS256 (got " + bytes.length + ")");
        }
        return new SecretKeySpec(bytes, "HmacSHA256");
    }
}
