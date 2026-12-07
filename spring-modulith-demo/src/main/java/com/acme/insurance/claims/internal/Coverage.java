package com.acme.insurance.claims.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "coverages")
public class Coverage {

    @Id
    private UUID id;

    @Column(name = "policy_id", nullable = false, unique = true)
    private UUID policyId;

    @Column(name = "invoice_id")
    private UUID invoiceId;

    @Column(name = "opened_at", nullable = false)
    private Instant openedAt;

    protected Coverage() {
        // for JPA
    }

    Coverage(UUID policyId) {
        this.id = UUID.randomUUID();
        this.policyId = policyId;
        this.openedAt = Instant.now();
    }

    void attachInvoice(UUID invoiceId) {
        this.invoiceId = invoiceId;
    }

    public UUID getId() {
        return id;
    }

    public UUID getPolicyId() {
        return policyId;
    }

    public UUID getInvoiceId() {
        return invoiceId;
    }

    public Instant getOpenedAt() {
        return openedAt;
    }
}
