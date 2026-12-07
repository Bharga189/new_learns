package com.acme.insurance.policy.client;

import com.acme.insurance.contracts.CoverageDto;
import com.acme.insurance.contracts.CoverageRequest;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class ClaimsClient {

    private final RestClient http;

    public ClaimsClient(@Qualifier("claimsRestClient") RestClient http) {
        this.http = http;
    }

    /** Idempotent on policyId, so retrying is safe. */
    @Retry(name = "claims")
    @CircuitBreaker(name = "claims")
    public CoverageDto openCoverage(UUID policyId, BigDecimal coverageAmount) {
        return http.post()
                .uri("/internal/coverages")
                .body(new CoverageRequest(policyId, coverageAmount))
                .retrieve()
                .body(CoverageDto.class);
    }

    /** Idempotent compensation. */
    @CircuitBreaker(name = "claims")
    public void cancelCoverage(UUID policyId) {
        http.delete()
                .uri("/internal/coverages/{policyId}", policyId)
                .retrieve()
                .toBodilessEntity();
    }
}
