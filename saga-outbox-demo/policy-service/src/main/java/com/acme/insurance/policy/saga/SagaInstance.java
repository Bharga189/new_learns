package com.acme.insurance.policy.saga;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * Durable saga state. Persisting each step is what makes the saga resumable
 * and debuggable after a crash; an in-memory counter would lose the fact that
 * an invoice was already created.
 */
@Entity
@Table(name = "saga_instances")
public class SagaInstance {

    @Id
    private UUID id;

    @Column(name = "policy_id", nullable = false, unique = true)
    private UUID policyId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SagaState state;

    @Column(nullable = false, length = 50)
    private String step;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SagaInstance() {
        // for JPA
    }

    private SagaInstance(UUID policyId) {
        this.id = UUID.randomUUID();
        this.policyId = policyId;
        this.state = SagaState.STARTED;
        this.step = "policy.created";
        this.updatedAt = Instant.now();
    }

    public static SagaInstance start(UUID policyId) {
        return new SagaInstance(policyId);
    }

    public void moveTo(SagaState next, String step) {
        this.state = next;
        this.step = step;
        this.updatedAt = Instant.now();
    }

    public void fail(String step, String error) {
        this.state = SagaState.FAILED;
        this.step = step;
        this.lastError = truncate(error);
        this.updatedAt = Instant.now();
    }

    private static String truncate(String value) {
        if (value == null || value.length() <= 1000) {
            return value;
        }
        return value.substring(0, 1000);
    }

    public UUID getPolicyId() {
        return policyId;
    }

    public SagaState getState() {
        return state;
    }

    public String getStep() {
        return step;
    }

    public String getLastError() {
        return lastError;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
