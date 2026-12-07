package com.acme.insurance.billing.internal;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceService invoices;

    InvoiceController(InvoiceService invoices) {
        this.invoices = invoices;
    }

    public record InvoiceResponse(UUID id, UUID policyId, BigDecimal amount, Instant issuedAt) {
        static InvoiceResponse of(Invoice invoice) {
            return new InvoiceResponse(
                    invoice.getId(), invoice.getPolicyId(), invoice.getAmount(), invoice.getIssuedAt());
        }
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BILLING_CLERK', 'BILLING_MANAGER')")
    public List<InvoiceResponse> list() {
        return invoices.findAll().stream().map(InvoiceResponse::of).toList();
    }
}
