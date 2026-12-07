package com.acme.insurance.policy.saga;

public enum SagaState {
    STARTED,
    INVOICED,
    COVERED,
    COMPLETED,
    COMPENSATING,
    FAILED
}
