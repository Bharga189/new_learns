package com.acme.insurance.contracts;

import java.time.Instant;
import java.util.UUID;

/** Published when the saga could not complete and the policy was rolled back. */
public record PolicyCancelled(
        UUID policyId,
        String reason,
        Instant cancelledAt) {
}
