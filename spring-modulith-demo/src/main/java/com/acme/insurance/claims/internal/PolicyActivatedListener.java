package com.acme.insurance.claims.internal;

import com.acme.insurance.policy.api.PolicyActivated;
import org.springframework.modulith.ApplicationModuleListener;
import org.springframework.stereotype.Component;

@Component("claimsPolicyActivatedListener")
class PolicyActivatedListener {

    private final CoverageService coverages;

    PolicyActivatedListener(CoverageService coverages) {
        this.coverages = coverages;
    }

    @ApplicationModuleListener
    void on(PolicyActivated event) {
        coverages.open(event.policyId());
    }
}
