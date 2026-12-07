package com.acme.insurance.policy.client;

import com.acme.insurance.contracts.InvoiceDto;
import com.acme.insurance.contracts.InvoiceRequest;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import io.github.resilience4j.retry.annotation.Retry;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.math.BigDecimal;
import java.util.UUID;

@Component
public class BillingClient {

    private final RestClient http;

    public BillingClient(@Qualifier("billingRestClient") RestClient http) {
        this.http = http;
    }

    /**
     * Safe to retry because billing treats policyId as the idempotency key:
     * a repeated call returns the existing invoice instead of creating another.
     */
    @Retry(name = "billing")
    @CircuitBreaker(name = "billing")
    public InvoiceDto createInvoice(UUID policyId, BigDecimal amount) {
        return http.post()
                .uri("/internal/invoices")
                .header("Idempotency-Key", "policy-" + policyId)
                .body(new InvoiceRequest(policyId, amount, "USD"))
                .retrieve()
                .body(InvoiceDto.class);
    }

    /** Idempotent compensation: voiding an already-void invoice is a no-op. */
    @CircuitBreaker(name = "billing")
    public void voidInvoice(UUID policyId) {
        http.delete()
                .uri("/internal/invoices/{policyId}", policyId)
                .retrieve()
                .toBodilessEntity();
    }
}
