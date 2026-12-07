package com.acme.insurance.policy.domain;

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
@Table(name = "policies")
public class Policy {

    @Id
    private UUID id;

    @Column(name = "customer_id", nullable = false)
    private String customerId;

    @Column(name = "coverage_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal coverageAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PolicyStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Policy() {
        // for JPA
    }

    private Policy(String customerId, BigDecimal coverageAmount) {
        this.id = UUID.randomUUID();
        this.customerId = customerId;
        this.coverageAmount = coverageAmount;
        this.status = PolicyStatus.PENDING;
        this.createdAt = Instant.now();
        this.updatedAt = this.createdAt;
    }

    public static Policy pending(String customerId, BigDecimal coverageAmount) {
        return new Policy(customerId, coverageAmount);
    }

    public void activate() {
        if (status != PolicyStatus.PENDING) {
            throw new IllegalStateException("Only a pending policy can be activated, was " + status);
        }
        status = PolicyStatus.ACTIVE;
        updatedAt = Instant.now();
    }

    public void cancel() {
        if (status == PolicyStatus.CANCELLED) {
            return;
        }
        status = PolicyStatus.CANCELLED;
        updatedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public String getCustomerId() {
        return customerId;
    }

    public BigDecimal getCoverageAmount() {
        return coverageAmount;
    }

    public PolicyStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
