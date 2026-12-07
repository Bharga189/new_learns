package com.acme.insurance.claims.internal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CoverageService {

    private final CoverageRepository coverages;

    CoverageService(CoverageRepository coverages) {
        this.coverages = coverages;
    }

    @Transactional
    public Coverage open(UUID policyId) {
        return coverages.findByPolicyId(policyId)
                .orElseGet(() -> coverages.save(new Coverage(policyId)));
    }

    @Transactional
    public void attachInvoice(UUID policyId, UUID invoiceId) {
        coverages.findByPolicyId(policyId).ifPresent(coverage -> coverage.attachInvoice(invoiceId));
    }

    @Transactional(readOnly = true)
    public List<Coverage> findAll() {
        return coverages.findAllByOrderByOpenedAtDesc();
    }
}
