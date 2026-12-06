package io.safeguard.insurance.claim;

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
@Table(name = "claims")
public class Claim {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    public UUID id;

    @Column(name = "claim_number", nullable = false, unique = true)
    public String claimNumber;

    @Column(name = "policy_id", nullable = false)
    public UUID policyId;

    @Column(name = "customer_id", nullable = false)
    public UUID customerId;

    @Column(nullable = false, precision = 14, scale = 2)
    public BigDecimal amount;

    @Column(nullable = false, length = 2000)
    public String description;

    @Column(name = "incident_date", nullable = false)
    public LocalDate incidentDate;

    @Column(name = "filed_date", nullable = false)
    public LocalDate filedDate = LocalDate.now();

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public ClaimStatus status = ClaimStatus.Submitted;

    @Column(name = "reviewer_note", length = 2000)
    public String reviewerNote;

    public Claim() {
    }
}
