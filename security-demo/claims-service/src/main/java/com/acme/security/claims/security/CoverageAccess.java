package com.acme.security.claims.security;

import com.acme.security.claims.domain.Coverage;
import com.acme.security.claims.domain.CoverageStore;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

/**
 * Record-level authorization: the part a role cannot express. A role says "this person may
 * approve claims"; this bean says "this person may approve <i>this</i> claim".
 *
 * <p>Called from {@code @PreAuthorize}, so the rule is declared next to the method it protects
 * and is unit-testable on its own.
 */
@Component("coverageAccess")
public class CoverageAccess {

    /** Regional adjusters may only settle amounts up to this limit; larger claims need a human. */
    private static final BigDecimal SETTLE_LIMIT = new BigDecimal("50000.00");

    private final CoverageStore coverages;

    public CoverageAccess(CoverageStore coverages) {
        this.coverages = coverages;
    }

    public boolean canRead(UUID coverageId, Authentication authentication) {
        return sameRegion(coverageId, authentication);
    }

    public boolean canApprove(UUID coverageId, Authentication authentication) {
        return sameRegion(coverageId, authentication) && hasStatus(coverageId, Coverage.Status.OPEN);
    }

    public boolean canSettle(UUID coverageId, BigDecimal amount, Authentication authentication) {
        return sameRegion(coverageId, authentication)
                && hasStatus(coverageId, Coverage.Status.APPROVED)
                && amount != null
                && amount.compareTo(SETTLE_LIMIT) <= 0;
    }

    /** The region claim the caller was issued. Absent claim means no record access at all. */
    public Optional<String> region(Authentication authentication) {
        if (authentication instanceof JwtAuthenticationToken jwt) {
            return Optional.ofNullable(jwt.getToken().getClaimAsString("region"));
        }
        return Optional.empty();
    }

    private boolean sameRegion(UUID coverageId, Authentication authentication) {
        return region(authentication)
                .flatMap(region -> coverages.find(coverageId)
                        .filter(coverage -> coverage.region().equals(region)))
                .isPresent();
    }

    private boolean hasStatus(UUID coverageId, Coverage.Status status) {
        return coverages.find(coverageId)
                .filter(coverage -> coverage.status() == status)
                .isPresent();
    }
}
