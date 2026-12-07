package com.acme.insurance.policy.internal;

import com.acme.insurance.policy.api.PolicyActivated;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * The module's only entry point for state changes. The event is published inside the
 * transaction that changes the policy, so Spring Modulith's registry can write the
 * publication and the state change atomically.
 */
@Service
public class PolicyService {

    private final PolicyRepository policies;
    private final ApplicationEventPublisher events;

    PolicyService(PolicyRepository policies, ApplicationEventPublisher events) {
        this.policies = policies;
        this.events = events;
    }

    @Transactional
    public Policy create(String holder, BigDecimal premium) {
        return policies.save(Policy.draft(holder, premium));
    }

    @Transactional
    public Policy activate(UUID policyId) {
        Policy policy = policies.findById(policyId)
                .orElseThrow(() -> new NoSuchElementException("No policy " + policyId));

        policy.activate();
        events.publishEvent(new PolicyActivated(policy.getId(), policy.getHolder(), policy.getPremium()));
        return policy;
    }

    @Transactional(readOnly = true)
    public List<Policy> findAll() {
        return policies.findAll();
    }
}
