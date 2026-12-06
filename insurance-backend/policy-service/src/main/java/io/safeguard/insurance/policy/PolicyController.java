package io.safeguard.insurance.policy;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Year;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {
    private final PolicyRepository policies;

    public PolicyController(PolicyRepository policies) {
        this.policies = policies;
    }

    @GetMapping
    public List<Policy> list() {
        return policies.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/{id}")
    public Policy get(@PathVariable UUID id) {
        return policies.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Policy not found."));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Policy create(@Valid @RequestBody PolicyRequest request) {
        Policy policy = new Policy();
        policy.policyNumber = nextPolicyNumber(request.type());
        apply(policy, request);
        policy.createdAt = LocalDate.now();
        return policies.save(policy);
    }

    @PutMapping("/{id}")
    public Policy update(@PathVariable UUID id, @Valid @RequestBody PolicyRequest request) {
        Policy policy = get(id);
        apply(policy, request);
        return policies.save(policy);
    }

    @PatchMapping("/{id}/status")
    public Policy changeStatus(@PathVariable UUID id, @Valid @RequestBody StatusRequest request) {
        Policy policy = get(id);
        policy.status = request.status();
        return policies.save(policy);
    }

    private void apply(Policy policy, PolicyRequest request) {
        policy.customerId = request.customerId();
        policy.type = request.type();
        policy.coverageAmount = request.coverageAmount();
        policy.premium = request.premium();
        policy.startDate = request.startDate();
        policy.endDate = request.endDate();
        policy.status = request.status() == null ? PolicyStatus.Pending : request.status();
        policy.description = request.description();
    }

    private String nextPolicyNumber(PolicyType type) {
        String prefix = switch (type) {
            case Auto -> "AUTO";
            case Home -> "HOME";
            case Life -> "LIFE";
            case Health -> "HLTH";
            case Travel -> "TRVL";
        };
        String number;
        do {
            number = prefix + "-" + Year.now() + "-" + ThreadLocalRandom.current().nextInt(1000, 10000);
        } while (policies.existsByPolicyNumber(number));
        return number;
    }

    public record PolicyRequest(
            @NotNull UUID customerId,
            @NotNull PolicyType type,
            @NotNull @DecimalMin("0.01") BigDecimal coverageAmount,
            @NotNull @DecimalMin("0.00") BigDecimal premium,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            PolicyStatus status,
            String description
    ) {
    }

    public record StatusRequest(@NotNull PolicyStatus status) {
    }
}
