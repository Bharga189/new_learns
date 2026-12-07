package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Published once the saga has issued the policy. */
public record PolicyActivated(
        UUID policyId,
        String customerId,
        BigDecimal coverageAmount,
        Instant activatedAt) {
}
