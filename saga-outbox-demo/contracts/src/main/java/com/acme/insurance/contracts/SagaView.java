package com.acme.insurance.contracts;

import java.time.Instant;
import java.util.UUID;

/** Read model exposing the persisted state of the policy issuance saga. */
public record SagaView(
        UUID policyId,
        String state,
        String step,
        String lastError,
        Instant updatedAt) {
}
