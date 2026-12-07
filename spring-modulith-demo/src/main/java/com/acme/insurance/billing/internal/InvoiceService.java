package com.acme.insurance.billing.internal;

import com.acme.insurance.billing.events.InvoiceIssued;
import com.acme.insurance.policy.api.PolicyActivated;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class InvoiceService {

    private final InvoiceRepository invoices;
    private final ApplicationEventPublisher events;

    InvoiceService(InvoiceRepository invoices, ApplicationEventPublisher events) {
        this.invoices = invoices;
        this.events = events;
    }

    /**
     * Idempotent on the policy: listeners run at least once, and the unique constraint plus
     * this lookup keep a replay from creating a second invoice.
     */
    @Transactional
    public Invoice issueFor(PolicyActivated activated) {
        return invoices.findByPolicyId(activated.policyId()).orElseGet(() -> {
            Invoice invoice = invoices.save(new Invoice(activated.policyId(), activated.premium()));
            events.publishEvent(new InvoiceIssued(invoice.getId(), invoice.getPolicyId(), invoice.getAmount()));
            return invoice;
        });
    }

    @Transactional(readOnly = true)
    public List<Invoice> findAll() {
        return invoices.findAllByOrderByIssuedAtDesc();
    }
}
