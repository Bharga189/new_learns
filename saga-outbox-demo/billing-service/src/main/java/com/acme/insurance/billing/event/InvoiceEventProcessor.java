package com.acme.insurance.billing.event;

import com.acme.insurance.billing.domain.InvoiceRepository;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.PolicyActivated;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class InvoiceEventProcessor {

    private final InvoiceRepository invoices;
    private final ProcessedEventRepository processed;
    private final ObjectMapper objectMapper;

    public InvoiceEventProcessor(InvoiceRepository invoices,
                                 ProcessedEventRepository processed,
                                 ObjectMapper objectMapper) {
        this.invoices = invoices;
        this.processed = processed;
        this.objectMapper = objectMapper;
    }

    /**
     * Inserting the event id and applying the effect happen in one transaction.
     * If the insert hits the primary key, the whole thing rolls back and the
     * duplicate is ignored by the caller.
     */
    @Transactional
    public void handle(EventEnvelope envelope) {
        if (!"PolicyActivated".equals(envelope.type())) {
            return; // tolerant reader: ignore event types this service does not care about
        }
        PolicyActivated event = read(envelope);
        processed.saveAndFlush(new ProcessedEvent(envelope.eventId(), Instant.now()));
        invoices.findByPolicyId(event.policyId()).ifPresent(invoice -> invoice.confirm());
    }

    private PolicyActivated read(EventEnvelope envelope) {
        try {
            return objectMapper.treeToValue(envelope.payload(), PolicyActivated.class);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid PolicyActivated payload", e);
        }
    }
}
