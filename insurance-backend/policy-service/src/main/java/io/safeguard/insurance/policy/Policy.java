package io.safeguard.insurance.policy;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "policies")
public class Policy {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    public UUID id;

    @Column(name = "policy_number", nullable = false, unique = true)
    public String policyNumber;

    @Column(name = "customer_id", nullable = false)
    public UUID customerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public PolicyType type;

    @Column(name = "coverage_amount", nullable = false, precision = 14, scale = 2)
    public BigDecimal coverageAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    public BigDecimal premium;

    @Column(name = "start_date", nullable = false)
    public LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    public LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public PolicyStatus status;

    @Column(length = 1000)
    public String description;

    @Column(name = "created_at", nullable = false)
    public LocalDate createdAt = LocalDate.now();

    public Policy() {
    }
}
