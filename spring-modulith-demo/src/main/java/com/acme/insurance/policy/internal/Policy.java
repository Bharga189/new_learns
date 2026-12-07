package com.acme.insurance.policy.internal;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.UUID;

/** Internal to the {@code policy} module: no other module may see or inject this. */
@Entity
@Table(name = "policies")
public class Policy {

    @Id
    private UUID id;

    @Column(nullable = false)
    private String holder;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal premium;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PolicyStatus status;

    protected Policy() {
        // for JPA
    }

    private Policy(String holder, BigDecimal premium) {
        this.id = UUID.randomUUID();
        this.holder = holder;
        this.premium = premium;
        this.status = PolicyStatus.DRAFT;
    }

    public static Policy draft(String holder, BigDecimal premium) {
        return new Policy(holder, premium);
    }

    void activate() {
        if (status == PolicyStatus.ACTIVE) {
            throw new IllegalStateException("Policy " + id + " is already active");
        }
        status = PolicyStatus.ACTIVE;
    }

    public UUID getId() {
        return id;
    }

    public String getHolder() {
        return holder;
    }

    public BigDecimal getPremium() {
        return premium;
    }

    public PolicyStatus getStatus() {
        return status;
    }
}
