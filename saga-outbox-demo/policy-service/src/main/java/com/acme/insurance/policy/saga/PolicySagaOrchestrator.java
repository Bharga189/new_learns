package com.acme.insurance.policy.saga;

import com.acme.insurance.contracts.CreatePolicyRequest;
import com.acme.insurance.contracts.PolicyActivated;
import com.acme.insurance.contracts.PolicyCancelled;
import com.acme.insurance.contracts.PolicyDto;
import com.acme.insurance.policy.client.BillingClient;
import com.acme.insurance.policy.client.ClaimsClient;
import com.acme.insurance.policy.domain.Policy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

/**
 * Orchestration-based saga for policy issuance:
 *
 * <pre>
 * create(policy) -> invoice(policy) -> open coverage(policy) -> activate(policy)
 *        |                |                    |                       |
 *        +----------------+--------------------+--> compensate: cancel coverage, void invoice, cancel policy
 * </pre>
 *
 * The orchestrator belongs to the policy bounded context because issuing a
 * policy is the policy's use case; billing and claims stay unaware of the flow.
 */
@Service
public class PolicySagaOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(PolicySagaOrchestrator.class);

    private final SagaPersistence persistence;
    private final BillingClient billing;
    private final ClaimsClient claims;

    public PolicySagaOrchestrator(SagaPersistence persistence, BillingClient billing, ClaimsClient claims) {
        this.persistence = persistence;
        this.billing = billing;
        this.claims = claims;
    }

    public PolicyDto issue(CreatePolicyRequest request) {
        Policy policy = persistence.start(request);
        UUID policyId = policy.getId();
        log.info("Saga started policyId={}", policyId);

        try {
            billing.createInvoice(policyId, request.coverageAmount());
            persistence.markInvoiced(policyId);

            claims.openCoverage(policyId, request.coverageAmount());
            persistence.markCovered(policyId);

            persistence.complete(policyId, new PolicyActivated(
                    policyId, request.customerId(), request.coverageAmount(), Instant.now()));
            log.info("Saga completed policyId={}", policyId);
            return persistence.view(policyId);
        } catch (RuntimeException failure) {
            compensate(policyId, request, failure);
            throw new SagaFailedException(policyId, rootMessage(failure));
        }
    }

    /**
     * Compensations run in reverse order of the forward steps. Each one is
     * idempotent, and a failed compensation is logged rather than thrown:
     * the policy is still cancelled and the stranded resource is reconciled
     * out of band.
     */
    private void compensate(UUID policyId, CreatePolicyRequest request, RuntimeException failure) {
        log.warn("Saga failed policyId={} reason={} - starting compensation", policyId, failure.toString());
        persistence.markCompensating(policyId);

        try {
            claims.cancelCoverage(policyId);
        } catch (RuntimeException e) {
            log.error("Coverage compensation failed policyId={} (needs reconciliation)", policyId, e);
        }
        try {
            billing.voidInvoice(policyId);
        } catch (RuntimeException e) {
            log.error("Invoice compensation failed policyId={} (needs reconciliation)", policyId, e);
        }

        persistence.fail(policyId, new PolicyCancelled(policyId, rootMessage(failure), Instant.now()));
        log.info("Saga compensated policyId={} policy=CANCELLED", policyId);
    }

    private static String rootMessage(Throwable failure) {
        Throwable current = failure;
        while (current.getCause() != null && current.getCause() != current) {
            current = current.getCause();
        }
        String message = current.getMessage();
        return message == null ? current.getClass().getSimpleName() : message;
    }
}
