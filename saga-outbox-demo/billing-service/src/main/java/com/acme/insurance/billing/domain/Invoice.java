package com.acme.insurance.billing.domain;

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
@Table(name = "invoices")
public class Invoice {

    @Id
    private UUID id;

    /** Natural idempotency key: one first invoice per policy. */
    @Column(name = "policy_id", nullable = false, unique = true)
    private UUID policyId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 3)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private InvoiceStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Invoice() {
        // for JPA
    }

    private Invoice(UUID policyId, BigDecimal amount, String currency) {
        this.id = UUID.randomUUID();
        this.policyId = policyId;
        this.amount = amount;
        this.currency = currency;
        this.status = InvoiceStatus.PENDING;
        this.createdAt = Instant.now();
    }

    public static Invoice pending(UUID policyId, BigDecimal amount, String currency) {
        return new Invoice(policyId, amount, currency);
    }

    public void confirm() {
        if (status == InvoiceStatus.PENDING) {
            status = InvoiceStatus.CONFIRMED;
        }
    }

    /** Idempotent: voiding a void invoice is a no-op. */
    public void voidInvoice() {
        if (status != InvoiceStatus.VOID) {
            status = InvoiceStatus.VOID;
        }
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

    public String getCurrency() {
        return currency;
    }

    public InvoiceStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
