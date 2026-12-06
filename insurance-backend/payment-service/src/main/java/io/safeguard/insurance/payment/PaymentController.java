package io.safeguard.insurance.payment;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentRepository payments;

    public PaymentController(PaymentRepository payments) {
        this.payments = payments;
    }

    @GetMapping
    public List<Payment> list() {
        return payments.findAllByOrderByDueDateDesc();
    }

    @GetMapping("/{id}")
    public Payment get(@PathVariable UUID id) {
        return payments.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment not found."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Payment create(@Valid @RequestBody PaymentRequest request) {
        Payment payment = new Payment();
        payment.policyId = request.policyId();
        payment.customerId = request.customerId();
        payment.amount = request.amount();
        payment.method = request.method();
        payment.dueDate = request.dueDate();
        payment.reference = nextReference();
        payment.status = PaymentStatus.Paid;
        payment.paidDate = LocalDate.now();
        return payments.save(payment);
    }

    @PatchMapping("/{id}/status")
    public Payment changeStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
        Payment payment = get(id);
        payment.status = request.status();
        if (request.status() == PaymentStatus.Paid) {
            payment.paidDate = LocalDate.now();
        }
        return payments.save(payment);
    }

    private String nextReference() {
        String reference;
        do {
            reference = "TXN-" + ThreadLocalRandom.current().nextInt(10000, 100000);
        } while (payments.existsByReference(reference));
        return reference;
    }

    public record PaymentRequest(
            @NotNull UUID policyId,
            @NotNull UUID customerId,
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            @NotNull PaymentMethod method,
            @NotNull LocalDate dueDate
    ) {
    }

    public record StatusRequest(@NotNull PaymentStatus status) {
    }
}
