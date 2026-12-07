package com.acme.insurance.billing.domain;

import com.acme.insurance.contracts.InvoiceDto;
import com.acme.insurance.contracts.InvoiceRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class InvoiceService {

    private final InvoiceRepository invoices;

    public InvoiceService(InvoiceRepository invoices) {
        this.invoices = invoices;
    }

    /**
     * Idempotent create: a replay with the same policyId returns the invoice
     * that already exists instead of charging the customer twice.
     */
    @Transactional
    public InvoiceDto create(InvoiceRequest request) {
        return invoices.findByPolicyId(request.policyId())
                .map(InvoiceService::toDto)
                .orElseGet(() -> toDto(invoices.save(
                        Invoice.pending(request.policyId(), request.amount(), request.currency()))));
    }

    @Transactional
    public void voidInvoice(UUID policyId) {
        invoices.findByPolicyId(policyId).ifPresent(Invoice::voidInvoice);
    }

    @Transactional(readOnly = true)
    public InvoiceDto view(UUID policyId) {
        return invoices.findByPolicyId(policyId)
                .map(InvoiceService::toDto)
                .orElseThrow(() -> new NoSuchElementException("No invoice for policy " + policyId));
    }

    private static InvoiceDto toDto(Invoice invoice) {
        return new InvoiceDto(invoice.getId(), invoice.getPolicyId(), invoice.getAmount(),
                invoice.getCurrency(), invoice.getStatus().name());
    }
}
