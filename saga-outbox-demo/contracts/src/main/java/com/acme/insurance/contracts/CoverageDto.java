package com.acme.insurance.contracts;

import java.math.BigDecimal;
import java.util.UUID;

public record CoverageDto(
        UUID coverageId,
        UUID policyId,
        BigDecimal coverageAmount,
        String status) {
}
