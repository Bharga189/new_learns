package com.acme.insurance.claims.internal;

import com.acme.insurance.billing.events.InvoiceIssued;
import org.springframework.modulith.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component
class InvoiceIssuedListener {

    private final CoverageService coverages;

    InvoiceIssuedListener(CoverageService coverages) {
        this.coverages = coverages;
    }

    @ApplicationModuleListener
    void on(InvoiceIssued event) {
        coverages.attachInvoice(event.policyId(), event.invoiceId());
    }
}
