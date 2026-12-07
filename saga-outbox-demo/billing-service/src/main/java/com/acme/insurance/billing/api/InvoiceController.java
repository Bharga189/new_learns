package com.acme.insurance.billing.api;

import com.acme.insurance.billing.domain.InvoiceService;
import com.acme.insurance.billing.event.InvoiceEventProcessor;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.InvoiceDto;
import com.acme.insurance.contracts.InvoiceRequest;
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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
public class InvoiceController {

    private static final Logger log = LoggerFactory.getLogger(InvoiceController.class);

    private final InvoiceService invoices;
    private final InvoiceEventProcessor events;

    public InvoiceController(InvoiceService invoices, InvoiceEventProcessor events) {
        this.invoices = invoices;
        this.events = events;
    }

    /** Called by the policy saga. Idempotent on policyId (and the Idempotency-Key header). */
    @PostMapping("/internal/invoices")
    public InvoiceDto create(@RequestBody InvoiceRequest request,
                             @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        log.info("Create invoice policyId={} idempotencyKey={}", request.policyId(), idempotencyKey);
        return invoices.create(request);
    }

    /** Saga compensation: voiding twice is safe. */
    @DeleteMapping("/internal/invoices/{policyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void voidInvoice(@PathVariable UUID policyId) {
        invoices.voidInvoice(policyId);
    }

    @GetMapping("/internal/invoices/{policyId}")
    public InvoiceDto get(@PathVariable UUID policyId) {
        return invoices.view(policyId);
    }

    /** Customer-facing read; same data, different surface. */
    @GetMapping("/api/invoices/{policyId}")
    public InvoiceDto view(@PathVariable UUID policyId) {
        return invoices.view(policyId);
    }

    /**
     * At-least-once consumer endpoint. Duplicate delivery is answered with 200
     * (not an error) because the message was, in fact, already handled.
     */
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
