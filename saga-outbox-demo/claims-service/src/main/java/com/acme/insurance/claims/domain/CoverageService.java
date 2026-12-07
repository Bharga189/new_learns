package com.acme.insurance.claims.domain;

import com.acme.insurance.contracts.CoverageDto;
import com.acme.insurance.contracts.CoverageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.NoSuchElementException;
import java.util.UUID;

@Service
public class CoverageService {

    private final CoverageRepository coverages;

    public CoverageService(CoverageRepository coverages) {
        this.coverages = coverages;
    }

    /** Idempotent create: a replay returns the existing coverage. */
    @Transactional
    public CoverageDto open(CoverageRequest request) {
        return coverages.findByPolicyId(request.policyId())
                .map(CoverageService::toDto)
                .orElseGet(() -> toDto(coverages.save(
                        Coverage.pending(request.policyId(), request.coverageAmount()))));
    }

    @Transactional
    public void cancel(UUID policyId) {
        coverages.findByPolicyId(policyId).ifPresent(Coverage::cancel);
    }

    @Transactional(readOnly = true)
    public CoverageDto view(UUID policyId) {
        return coverages.findByPolicyId(policyId)
                .map(CoverageService::toDto)
                .orElseThrow(() -> new NoSuchElementException("No coverage for policy " + policyId));
    }

    private static CoverageDto toDto(Coverage coverage) {
        return new CoverageDto(coverage.getId(), coverage.getPolicyId(),
                coverage.getCoverageAmount(), coverage.getStatus().name());
    }
}
