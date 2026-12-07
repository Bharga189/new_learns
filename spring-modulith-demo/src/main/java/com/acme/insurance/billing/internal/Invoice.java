package com.acme.insurance.billing.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "invoices")
public class Invoice {

    @Id
    private UUID id;

    /** One invoice per policy, so a replayed event cannot bill twice. */
    @Column(name = "policy_id", nullable = false, unique = true)
    private UUID policyId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    protected Invoice() {
        // for JPA
    }

    Invoice(UUID policyId, BigDecimal amount) {
        this.id = UUID.randomUUID();
        this.policyId = policyId;
        this.amount = amount;
        this.issuedAt = Instant.now();
    }

    public UUID getId() {
        return id;
    }

    public UUID getPolicyId() {
        return policyId;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }
}
