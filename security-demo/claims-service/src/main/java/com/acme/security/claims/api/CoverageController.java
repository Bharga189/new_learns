package com.acme.security.claims.api;

import com.acme.security.claims.domain.Coverage;
import com.acme.security.claims.domain.CoverageStore;
import com.acme.security.claims.security.CoverageAccess;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

/**
 * Every decision point on the request path, in one file:
 *
 * <ol>
 *   <li><b>Role</b> — is this a viewer or an adjuster? ({@code hasRole})</li>
 *   <li><b>Scope</b> — was this token granted the action, or only read? ({@code hasAuthority('SCOPE_…')})</li>
 *   <li><b>Record</b> — may <i>this</i> caller touch <i>this</i> claim, for <i>this</i> amount?
 *       ({@code @coverageAccess})</li>
 * </ol>
 */
@RestController
class CoverageController {

    private final CoverageStore coverages;
    private final CoverageAccess access;

    CoverageController(CoverageStore coverages, CoverageAccess access) {
        this.coverages = coverages;
        this.access = access;
    }

    record CoverageResponse(UUID id, String holder, String region, BigDecimal amount, String status) {
        static CoverageResponse of(Coverage coverage) {
            return new CoverageResponse(coverage.id(), coverage.holder(), coverage.region(),
                    coverage.amount(), coverage.status().name());
        }
    }

    record EligibilityResponse(UUID coverageId, boolean eligible, String status) {
    }

    @GetMapping("/api/coverages")
    @PreAuthorize("hasAnyRole('CLAIMS_VIEWER', 'CLAIMS_ADJUSTER')")
    List<CoverageResponse> list(Authentication authentication) {
        // No visible region means an empty list, not every region's records.
        return access.region(authentication)
                .map(region -> coverages.findByRegion(region).stream().map(CoverageResponse::of).toList())
                .orElseGet(List::of);
    }

    @GetMapping("/api/coverages/{id}")
    @PreAuthorize("hasAnyRole('CLAIMS_VIEWER', 'CLAIMS_ADJUSTER') "
            + "and @coverageAccess.canRead(#id, authentication)")
    CoverageResponse get(@PathVariable UUID id) {
        return CoverageResponse.of(load(id));
    }

    @PostMapping("/api/coverages/{id}/approve")
    @PreAuthorize("hasRole('CLAIMS_ADJUSTER') "
            + "and hasAuthority('SCOPE_claims.approve') "
            + "and @coverageAccess.canApprove(#id, authentication)")
    CoverageResponse approve(@PathVariable UUID id) {
        return CoverageResponse.of(coverages.save(load(id).approve()));
    }

    @PostMapping("/api/coverages/{id}/settle")
    @PreAuthorize("hasRole('CLAIMS_ADJUSTER') "
            + "and hasAuthority('SCOPE_claims.settle') "
            + "and @coverageAccess.canSettle(#id, #amount, authentication)")
    CoverageResponse settle(@PathVariable UUID id, @RequestParam BigDecimal amount) {
        return CoverageResponse.of(coverages.save(load(id).settle()));
    }

    /**
     * Service-to-service endpoint. Only a client-credentials token with the SERVICE role and the
     * narrow scope can call it, so an end user's browser token is useless here.
     */
    @GetMapping("/internal/coverages/{id}/eligibility")
    @PreAuthorize("hasRole('SERVICE') and hasAuthority('SCOPE_coverages.read')")
    EligibilityResponse eligibility(@PathVariable UUID id) {
        Coverage coverage = load(id);
        boolean eligible = coverage.status() != Coverage.Status.SETTLED;
        return new EligibilityResponse(coverage.id(), eligible, coverage.status().name());
    }

    private Coverage load(UUID id) {
        return coverages.find(id).orElseThrow(() -> new NoSuchElementException("no coverage " + id));
    }

    @ExceptionHandler(NoSuchElementException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    void notFound(NoSuchElementException ignored) {
        // the status code is the response
    }

    @ExceptionHandler(IllegalStateException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void conflict(IllegalStateException ignored) {
        // e.g. approving an already-approved coverage
    }
}
