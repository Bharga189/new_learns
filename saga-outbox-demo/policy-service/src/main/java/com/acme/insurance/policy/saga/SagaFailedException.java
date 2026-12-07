package com.acme.insurance.policy.saga;

import java.util.UUID;

public class SagaFailedException extends RuntimeException {

    private final UUID policyId;

    public SagaFailedException(UUID policyId, String reason) {
        super(reason);
        this.policyId = policyId;
    }

    public UUID getPolicyId() {
        return policyId;
    }
}
