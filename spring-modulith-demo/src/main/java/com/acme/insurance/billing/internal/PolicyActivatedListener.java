package com.acme.insurance.billing.internal;

import com.acme.insurance.policy.api.PolicyActivated;
import org.springframework.modulith.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Runs after the policy transaction commits, asynchronously and in its own transaction.
 * If this fails, the event publication registry leaves the row incomplete so it can be
 * resubmitted instead of silently lost.
 */
// Explicit bean name: claims has a listener with the same simple class name, and two
// components cannot share the default bean name in one context.
@Component("billingPolicyActivatedListener")
class PolicyActivatedListener {

    private final InvoiceService invoices;

    PolicyActivatedListener(InvoiceService invoices) {
        this.invoices = invoices;
    }

    @ApplicationModuleListener
    void on(PolicyActivated event) {
        invoices.issueFor(event);
    }
}
