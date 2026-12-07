package com.acme.insurance.billing;

import com.acme.insurance.billing.internal.Invoice;
import com.acme.insurance.billing.internal.InvoiceRepository;
import com.acme.insurance.policy.api.PolicyActivated;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.modulith.test.ApplicationModuleTest;
import org.springframework.modulith.test.Scenario;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Boots only {@code billing} and the modules it may use, then drives it through events. */
@ApplicationModuleTest
class InvoiceIssuedOnActivationTests {

    @Autowired
    InvoiceRepository invoices;

    @Test
    void activatingAPolicyIssuesAnInvoice(Scenario scenario) {
        UUID policyId = UUID.randomUUID();

        scenario.publish(new PolicyActivated(policyId, "Ada Lovelace", new BigDecimal("120.00")))
                .andWaitForStateChange(() -> invoices.findByPolicyId(policyId))
                .andVerify(invoice -> assertThat(invoice)
                        .isPresent()
                        .get()
                        .extracting(Invoice::getAmount)
                        .isEqualTo(new BigDecimal("120.00")));
    }
}
