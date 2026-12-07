package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.util.UUID;

public record InvoiceDto(
        UUID invoiceId,
        UUID policyId,
        BigDecimal amount,
        String currency,
        String status) {
}
