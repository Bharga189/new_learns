package io.safeguard.insurance.payment;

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
@Table(name = "payments")
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    public UUID id;

    @Column(name = "policy_id", nullable = false)
    public UUID policyId;

    @Column(name = "customer_id", nullable = false)
    public UUID customerId;

    @Column(nullable = false, precision = 14, scale = 2)
    public BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public PaymentMethod method;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    public PaymentStatus status = PaymentStatus.Pending;

    @Column(name = "due_date", nullable = false)
    public LocalDate dueDate;

    @Column(name = "paid_date")
    public LocalDate paidDate;

    @Column(nullable = false, unique = true)
    public String reference;

    public Payment() {
    }
}
