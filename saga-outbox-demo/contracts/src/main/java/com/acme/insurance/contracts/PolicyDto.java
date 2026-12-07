package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PolicyDto(
        UUID id,
        String customerId,
        BigDecimal coverageAmount,
        String status,
        Instant createdAt) {
}
