package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * {@code policyId} is the natural idempotency key for invoice creation:
 * a policy has exactly one first invoice, so a replay returns the same invoice.
 */
public record InvoiceRequest(
        UUID policyId,
        BigDecimal amount,
        String currency) {
}
