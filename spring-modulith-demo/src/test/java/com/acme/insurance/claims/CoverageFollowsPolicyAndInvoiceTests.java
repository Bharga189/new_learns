package com.acme.insurance.claims;

import com.acme.insurance.billing.events.InvoiceIssued;
import com.acme.insurance.claims.internal.Coverage;
import com.acme.insurance.claims.internal.CoverageRepository;
import com.acme.insurance.policy.api.PolicyActivated;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.modulith.test.Scenario;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@ApplicationModuleTest
class CoverageFollowsPolicyAndInvoiceTests {

    @Autowired
    CoverageRepository coverages;

    @Test
    void coverageOpensOnActivationAndRecordsTheInvoice(Scenario scenario) {
        UUID policyId = UUID.randomUUID();
        UUID invoiceId = UUID.randomUUID();

        scenario.publish(new PolicyActivated(policyId, "Ada Lovelace", new BigDecimal("99.00")))
                .andWaitForStateChange(() -> coverages.findByPolicyId(policyId))
                .andVerify(coverage -> assertThat(coverage).isPresent());

        scenario.publish(new InvoiceIssued(invoiceId, policyId, new BigDecimal("99.00")))
                .andWaitForStateChange(() -> coverages.findByPolicyId(policyId).map(Coverage::getInvoiceId))
                .andVerify(recorded -> assertThat(recorded).contains(invoiceId));
    }
}
