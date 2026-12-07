package com.acme.insurance.claims.internal;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/coverages")
public class CoverageController {

    private final CoverageService coverages;

    CoverageController(CoverageService coverages) {
        this.coverages = coverages;
    }

    public record CoverageResponse(UUID id, UUID policyId, UUID invoiceId, Instant openedAt) {
        static CoverageResponse of(Coverage coverage) {
            return new CoverageResponse(
                    coverage.getId(), coverage.getPolicyId(), coverage.getInvoiceId(), coverage.getOpenedAt());
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('CLAIMS_ADJUSTER')")
    public List<CoverageResponse> list() {
        return coverages.findAll().stream().map(CoverageResponse::of).toList();
    }
}
