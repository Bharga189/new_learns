package com.acme.insurance.policy.config;

import com.acme.insurance.serviceauth.ServiceTokenMinter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

/**
 * One client per downstream service, each authorised for that service only:
 * the token on the billing client names {@code billing-service} as its audience
 * and is rejected by claims.
 */
@Configuration
public class HttpClientConfig {

    @Bean
    RestClient billingRestClient(@Value("${clients.billing.url}") String baseUrl,
                                 @Value("${clients.billing.audience}") String audience,
                                 ServiceTokenMinter tokens,
                                 RestClient.Builder builder) {
        return tokens.authorized(builder, audience)
                .baseUrl(baseUrl)
                .requestFactory(requestFactory())
                .build();
    }

    @Bean
    RestClient claimsRestClient(@Value("${clients.claims.url}") String baseUrl,
                                @Value("${clients.claims.audience}") String audience,
                                ServiceTokenMinter tokens,
                                RestClient.Builder builder) {
        return tokens.authorized(builder, audience)
                .baseUrl(baseUrl)
                .requestFactory(requestFactory())
                .build();
    }

    /**
     * Timeouts are not optional: a hung dependency without a read timeout
     * eventually exhausts the caller's threads.
     */
    public static ClientHttpRequestFactory requestFactory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofMillis(500));
        factory.setReadTimeout(Duration.ofSeconds(2));
        return factory;
    }
}
