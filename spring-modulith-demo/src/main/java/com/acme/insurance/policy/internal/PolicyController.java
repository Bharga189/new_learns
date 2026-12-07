package com.acme.insurance.policy.internal;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {

    private final PolicyService policies;

    PolicyController(PolicyService policies) {
        this.policies = policies;
    }

    public record CreatePolicyRequest(String holder, BigDecimal premium) {
    }

    public record PolicyResponse(UUID id, String holder, BigDecimal premium, String status) {
        static PolicyResponse of(Policy policy) {
            return new PolicyResponse(
                    policy.getId(), policy.getHolder(), policy.getPremium(), policy.getStatus().name());
        }
    }

    @PostMapping
    @PreAuthorize("hasRole('POLICY_AGENT')")
    public PolicyResponse create(@RequestBody CreatePolicyRequest request) {
        return PolicyResponse.of(policies.create(request.holder(), request.premium()));
    }

    @PostMapping("/{policyId}/activate")
    @PreAuthorize("hasRole('POLICY_AGENT')")
    public PolicyResponse activate(@PathVariable UUID policyId) {
        return PolicyResponse.of(policies.activate(policyId));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('POLICY_AGENT', 'POLICY_READER')")
    public List<PolicyResponse> list() {
        return policies.findAll().stream().map(PolicyResponse::of).toList();
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    public void notFound(NoSuchElementException ignored) {
        // the status code is the response
    }
}
