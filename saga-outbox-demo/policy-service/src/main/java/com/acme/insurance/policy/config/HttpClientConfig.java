package com.acme.insurance.policy.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.ClientHttpRequestFactory;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class HttpClientConfig {

    @Bean
    RestClient billingRestClient(@Value("${clients.billing.url}") String baseUrl, RestClient.Builder builder) {
        return builder.baseUrl(baseUrl).requestFactory(requestFactory()).build();
    }

    @Bean
    RestClient claimsRestClient(@Value("${clients.claims.url}") String baseUrl, RestClient.Builder builder) {
        return builder.baseUrl(baseUrl).requestFactory(requestFactory()).build();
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
