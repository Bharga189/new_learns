package com.acme.insurance.policy.api;

import com.acme.insurance.contracts.CreatePolicyRequest;
import com.acme.insurance.contracts.PolicyDto;
import com.acme.insurance.contracts.SagaView;
import com.acme.insurance.policy.saga.PolicySagaOrchestrator;
import com.acme.insurance.policy.saga.SagaPersistence;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/policies")
public class PolicyController {

    private final PolicySagaOrchestrator orchestrator;
    private final SagaPersistence persistence;

    public PolicyController(PolicySagaOrchestrator orchestrator, SagaPersistence persistence) {
        this.orchestrator = orchestrator;
        this.persistence = persistence;
    }

    /** Runs the synchronous saga; returns 201 only when every step succeeded. */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PolicyDto issue(@Valid @RequestBody CreatePolicyRequest request) {
        return orchestrator.issue(request);
    }

    @GetMapping("/{id}")
    public PolicyDto get(@PathVariable UUID id) {
        return persistence.view(id);
    }

    @GetMapping
    public List<PolicyDto> list() {
        return persistence.viewAll();
    }

    /** Shows how far the saga got, even when the API returned 503. */
    @GetMapping("/{id}/saga")
    public SagaView saga(@PathVariable UUID id) {
        return persistence.sagaView(id);
    }
}
