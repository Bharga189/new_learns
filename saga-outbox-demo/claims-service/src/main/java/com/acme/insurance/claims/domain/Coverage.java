package com.acme.insurance.claims.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "coverages")
public class Coverage {

    @Id
    private UUID id;

    /** Natural idempotency key: one coverage per policy. */
    @Column(name = "policy_id", nullable = false, unique = true)
    private UUID policyId;

    @Column(name = "coverage_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal coverageAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CoverageStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Coverage() {
        // for JPA
    }

    private Coverage(UUID policyId, BigDecimal coverageAmount) {
        this.id = UUID.randomUUID();
        this.policyId = policyId;
        this.coverageAmount = coverageAmount;
        this.status = CoverageStatus.PENDING;
        this.createdAt = Instant.now();
    }

    public static Coverage pending(UUID policyId, BigDecimal coverageAmount) {
        return new Coverage(policyId, coverageAmount);
    }

    public void activate() {
        if (status == CoverageStatus.PENDING) {
            status = CoverageStatus.ACTIVE;
        }
    }

    /** Idempotent compensation. */
    public void cancel() {
        if (status != CoverageStatus.CANCELLED) {
            status = CoverageStatus.CANCELLED;
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getPolicyId() {
        return policyId;
    }

    public BigDecimal getCoverageAmount() {
        return coverageAmount;
    }

    public CoverageStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
