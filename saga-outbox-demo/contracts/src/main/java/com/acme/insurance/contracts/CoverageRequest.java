package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.util.UUID;

/** {@code policyId} is the natural idempotency key for coverage creation. */
public record CoverageRequest(
        UUID policyId,
        BigDecimal coverageAmount) {
}
