package com.acme.security.claims.domain;

import java.math.BigDecimal;
import java.util.UUID;

public record Coverage(UUID id, String holder, String region, BigDecimal amount, Status status) {

    public enum Status { OPEN, APPROVED, SETTLED }

    public Coverage approve() {
        if (status != Status.OPEN) {
            throw new IllegalStateException("only an OPEN coverage can be approved, was " + status);
        }
        return new Coverage(id, holder, region, amount, Status.APPROVED);
    }

    public Coverage settle() {
        if (status != Status.APPROVED) {
            throw new IllegalStateException("only an APPROVED coverage can be settled, was " + status);
        }
        return new Coverage(id, holder, region, amount, Status.SETTLED);
    }
}
