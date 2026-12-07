package com.acme.insurance.policy.saga;

import com.acme.insurance.contracts.CreatePolicyRequest;
import com.acme.insurance.contracts.PolicyActivated;
import com.acme.insurance.contracts.PolicyCancelled;
import com.acme.insurance.contracts.PolicyDto;
import com.acme.insurance.contracts.SagaView;
import com.acme.insurance.policy.domain.Policy;
import com.acme.insurance.policy.domain.PolicyRepository;
import com.acme.insurance.policy.outbox.OutboxEvent;
import com.acme.insurance.policy.outbox.OutboxRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * Every state transition is its own short local transaction. Remote calls happen
 * between these methods, never inside a transaction: holding a DB transaction
 * open across an HTTP call is how connection pools die.
 */
@Service
public class SagaPersistence {

    private final PolicyRepository policies;
    private final SagaRepository sagas;
    private final OutboxRepository outbox;
    private final ObjectMapper objectMapper;

    public SagaPersistence(PolicyRepository policies,
                           SagaRepository sagas,
                           OutboxRepository outbox,
                           ObjectMapper objectMapper) {
        this.policies = policies;
        this.sagas = sagas;
        this.outbox = outbox;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public Policy start(CreatePolicyRequest request) {
        Policy policy = policies.save(Policy.pending(request.customerId(), request.coverageAmount()));
        sagas.save(SagaInstance.start(policy.getId()));
        return policy;
    }

    @Transactional
    public void markInvoiced(UUID policyId) {
        saga(policyId).moveTo(SagaState.INVOICED, "invoice.created");
    }

    @Transactional
    public void markCovered(UUID policyId) {
        saga(policyId).moveTo(SagaState.COVERED, "coverage.opened");
    }

    /** Activates the policy and enqueues the event in the same local transaction. */
    @Transactional
    public void complete(UUID policyId, PolicyActivated event) {
        policy(policyId).activate();
        saga(policyId).moveTo(SagaState.COMPLETED, "policy.activated");
        enqueue("PolicyActivated", event);
    }

    @Transactional
    public void markCompensating(UUID policyId) {
        saga(policyId).moveTo(SagaState.COMPENSATING, "rolling.back");
    }

    /** Cancels the policy and enqueues the cancellation event atomically. */
    @Transactional
    public void fail(UUID policyId, PolicyCancelled event) {
        policy(policyId).cancel();
        saga(policyId).fail("policy.cancelled", event.reason());
        enqueue("PolicyCancelled", event);
    }

    @Transactional(readOnly = true)
    public PolicyDto view(UUID policyId) {
        return toDto(policy(policyId));
    }

    @Transactional(readOnly = true)
    public List<PolicyDto> viewAll() {
        return policies.findAll().stream().map(SagaPersistence::toDto).toList();
    }

    @Transactional(readOnly = true)
    public SagaView sagaView(UUID policyId) {
        SagaInstance saga = saga(policyId);
        return new SagaView(saga.getPolicyId(), saga.getState().name(),
                saga.getStep(), saga.getLastError(), saga.getUpdatedAt());
    }

    private Policy policy(UUID policyId) {
        return policies.findById(policyId)
                .orElseThrow(() -> new NoSuchElementException("Policy not found: " + policyId));
    }

    private SagaInstance saga(UUID policyId) {
        return sagas.findByPolicyId(policyId)
                .orElseThrow(() -> new NoSuchElementException("Saga not found: " + policyId));
    }

    private void enqueue(String type, Object payload) {
        try {
            outbox.save(OutboxEvent.pending(type, objectMapper.writeValueAsString(payload)));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialise event " + type, e);
        }
    }

    private static PolicyDto toDto(Policy policy) {
        return new PolicyDto(policy.getId(), policy.getCustomerId(), policy.getCoverageAmount(),
                policy.getStatus().name(), policy.getCreatedAt());
    }
}
