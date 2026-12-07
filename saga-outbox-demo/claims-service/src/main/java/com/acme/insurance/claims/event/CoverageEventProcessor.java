package com.acme.insurance.claims.event;

import com.acme.insurance.claims.domain.CoverageRepository;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.PolicyActivated;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class CoverageEventProcessor {

    private final CoverageRepository coverages;
    private final ProcessedEventRepository processed;
    private final ObjectMapper objectMapper;

    public CoverageEventProcessor(CoverageRepository coverages,
                                  ProcessedEventRepository processed,
                                  ObjectMapper objectMapper) {
        this.coverages = coverages;
        this.processed = processed;
        this.objectMapper = objectMapper;
    }

    /**
     * @return {@code false} when the event was already processed; the effect is
     *         then skipped. The primary key on {@code processed_events} is the
     *         backstop for two consumers racing on the same event.
     */
    @Transactional
    public boolean handle(EventEnvelope envelope) {
        if (!"PolicyActivated".equals(envelope.type())) {
            return true;
        }
        if (processed.existsById(envelope.eventId())) {
            return false;
        }
        PolicyActivated event = read(envelope);
        processed.saveAndFlush(new ProcessedEvent(envelope.eventId(), Instant.now()));
        coverages.findByPolicyId(event.policyId()).ifPresent(coverage -> coverage.activate());
        return true;
    }

    private PolicyActivated read(EventEnvelope envelope) {
        try {
            return objectMapper.treeToValue(envelope.payload(), PolicyActivated.class);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid PolicyActivated payload", e);
        }
    }
}
