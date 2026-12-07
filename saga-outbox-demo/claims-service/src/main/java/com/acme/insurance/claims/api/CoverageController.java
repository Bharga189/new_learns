package com.acme.insurance.claims.api;

import com.acme.insurance.claims.domain.CoverageService;
import com.acme.insurance.claims.event.CoverageEventProcessor;
import com.acme.insurance.contracts.CoverageDto;
import com.acme.insurance.contracts.CoverageRequest;
import com.acme.insurance.contracts.EventEnvelope;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
public class CoverageController {

    private static final Logger log = LoggerFactory.getLogger(CoverageController.class);

    private final CoverageService coverages;
    private final CoverageEventProcessor events;

    public CoverageController(CoverageService coverages, CoverageEventProcessor events) {
        this.coverages = coverages;
        this.events = events;
    }

    /** Called by the policy saga. Idempotent on policyId. */
    @PostMapping("/internal/coverages")
    public CoverageDto open(@RequestBody CoverageRequest request) {
        return coverages.open(request);
    }

    /** Saga compensation. */
    @DeleteMapping("/internal/coverages/{policyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable UUID policyId) {
        coverages.cancel(policyId);
    }

    @GetMapping("/internal/coverages/{policyId}")
    public CoverageDto get(@PathVariable UUID policyId) {
        return coverages.view(policyId);
    }

    @GetMapping("/api/coverages/{policyId}")
    public CoverageDto view(@PathVariable UUID policyId) {
        return coverages.view(policyId);
    }

    @PostMapping("/internal/events")
    public ResponseEntity<Void> receive(@RequestBody EventEnvelope envelope) {
        try {
            if (!events.handle(envelope)) {
                log.info("Duplicate event {} ignored", envelope.eventId());
            }
        } catch (DataIntegrityViolationException duplicate) {
            log.info("Duplicate event {} ignored", envelope.eventId());
        }
        return ResponseEntity.ok().build();
    }
}
