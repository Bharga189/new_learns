package com.acme.insurance.billing.events;

import java.math.BigDecimal;
import java.util.UUID;

/** Published by {@code billing} after an invoice exists; consumed by {@code claims}. */
public record InvoiceIssued(UUID invoiceId, UUID policyId, BigDecimal amount) {
}
