package com.acme.insurance.policy.saga;

import com.acme.insurance.contracts.CoverageDto;
import com.acme.insurance.contracts.CreatePolicyRequest;
import com.acme.insurance.contracts.InvoiceDto;
import com.acme.insurance.contracts.PolicyDto;
import com.acme.insurance.policy.client.BillingClient;
import com.acme.insurance.policy.client.ClaimsClient;
import com.acme.insurance.policy.domain.PolicyRepository;
import com.acme.insurance.policy.domain.PolicyStatus;
import com.acme.insurance.policy.outbox.OutboxEvent;
import com.acme.insurance.policy.outbox.OutboxRepository;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import javax.sql.DataSource;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@SpringBootTest(properties = "outbox.relay-enabled=false")
@Import(PolicySagaTest.PostgresConfig.class)
class PolicySagaTest {

    @Autowired
    private PolicySagaOrchestrator orchestrator;
    @Autowired
    private PolicyRepository policies;
    @Autowired
    private SagaRepository sagas;
    @Autowired
    private OutboxRepository outbox;

    @MockitoBean
    private BillingClient billing;
    @MockitoBean
    private ClaimsClient claims;

    @Test
    void happyPathActivatesPolicyAndEnqueuesEvent() {
        BigDecimal amount = new BigDecimal("1200.00");
        given(billing.createInvoice(any(), any()))
                .willAnswer(inv -> new InvoiceDto(UUID.randomUUID(), inv.getArgument(0), amount, "USD", "PENDING"));
        given(claims.openCoverage(any(), any()))
                .willAnswer(inv -> new CoverageDto(UUID.randomUUID(), inv.getArgument(0), amount, "PENDING"));

        PolicyDto result = orchestrator.issue(new CreatePolicyRequest("customer-1", amount));

        assertThat(result.status()).isEqualTo(PolicyStatus.ACTIVE.name());
        assertThat(sagas.findByPolicyId(result.id()).orElseThrow().getState())
                .isEqualTo(SagaState.COMPLETED);
        assertThat(outboxFor(result.id()))
                .extracting(OutboxEvent::getEventType)
                .containsExactly("PolicyActivated");
    }

    @Test
    void failedClaimsCallCompensatesInvoiceAndCancelsPolicy() {
        BigDecimal amount = new BigDecimal("900.00");
        given(billing.createInvoice(any(), any()))
                .willAnswer(inv -> new InvoiceDto(UUID.randomUUID(), inv.getArgument(0), amount, "USD", "PENDING"));
        given(claims.openCoverage(any(), any()))
                .willThrow(new RuntimeException("claims service unavailable"));

        assertThatThrownBy(() -> orchestrator.issue(new CreatePolicyRequest("customer-2", amount)))
                .isInstanceOf(SagaFailedException.class);

        var policy = policies.findAll().stream()
                .filter(p -> p.getCustomerId().equals("customer-2"))
                .findFirst().orElseThrow();

        assertThat(policy.getStatus()).isEqualTo(PolicyStatus.CANCELLED);
        assertThat(sagas.findByPolicyId(policy.getId()).orElseThrow().getState())
                .isEqualTo(SagaState.FAILED);
        assertThat(outboxFor(policy.getId()))
                .extracting(OutboxEvent::getEventType)
                .containsExactly("PolicyCancelled");

        verify(billing).voidInvoice(policy.getId());
        verify(claims).cancelCoverage(policy.getId());
    }

    private List<OutboxEvent> outboxFor(UUID policyId) {
        return outbox.findAll().stream()
                .filter(e -> e.getPayload().contains(policyId.toString()))
                .toList();
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class PostgresConfig {

        @Bean
        EmbeddedPostgres embeddedPostgres() throws IOException {
            return EmbeddedPostgres.builder().start();
        }

        @Bean
        DataSource dataSource(EmbeddedPostgres postgres) {
            return postgres.getPostgresDatabase();
        }
    }
}
