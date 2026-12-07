package com.acme.insurance.serviceauth;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.core.env.Environment;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Clock;

/**
 * Wires the two halves of service authentication into every service that has
 * this module on its classpath:
 *
 * <ul>
 *   <li>a {@link ServiceTokenMinter}, so outbound calls can authenticate;</li>
 *   <li>a resource-server filter chain, so {@code /internal/**} only answers
 *       callers presenting a valid token for <em>this</em> service.</li>
 * </ul>
 *
 * <p>Everything else stays public: the {@code /api/**} surface is the
 * customer-facing API of the demo and sits behind whatever edge the deployment
 * provides. Locking it here would force every curl in the README to mint a user
 * token, which teaches nothing about the saga.</p>
 */
@AutoConfiguration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@EnableConfigurationProperties(ServiceAuthProperties.class)
public class ServiceAuthAutoConfiguration {

    private final Environment environment;

    public ServiceAuthAutoConfiguration(Environment environment) {
        this.environment = environment;
    }

    @Bean
    public ServiceTokenMinter serviceTokenMinter(ServiceAuthProperties properties) {
        return new ServiceTokenMinter(properties, serviceName(), Clock.systemUTC());
    }

    @Bean
    public JwtDecoder serviceJwtDecoder(ServiceAuthProperties properties) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(new SecretKeySpec(
                        properties.secret().getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefaultWithIssuer(properties.issuer()),
                new ServiceAudienceValidator(serviceName())));
        return decoder;
    }

    @Bean
    public SecurityFilterChain serviceAuthFilterChain(HttpSecurity http) throws Exception {
        String requiredScope = "SCOPE_" + ServiceTokenMinter.SCOPE;
        http
                .csrf(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .formLogin(AbstractHttpConfigurer::disable)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // Liveness and metrics are for the platform, not for callers.
                        .requestMatchers("/actuator/health", "/actuator/health/**", "/actuator/info").permitAll()
                        .requestMatchers("/internal/**").hasAuthority(requiredScope)
                        .anyRequest().permitAll())
                .oauth2ResourceServer(resourceServer -> resourceServer.jwt(Customizer.withDefaults()));
        return http.build();
    }

    /**
     * The audience of a token is the name of the service it is meant for, so the
     * service's own {@code spring.application.name} is the check that matters.
     */
    private String serviceName() {
        return environment.getProperty("spring.application.name", "unknown-service");
    }
}
