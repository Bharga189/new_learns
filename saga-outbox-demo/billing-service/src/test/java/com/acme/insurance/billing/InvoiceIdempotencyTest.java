package com.acme.insurance.billing;

import com.acme.insurance.billing.domain.InvoiceRepository;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.InvoiceRequest;
import com.acme.insurance.contracts.PolicyActivated;
import com.acme.insurance.serviceauth.ServiceTokenMinter;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// The Kafka listener is off: this class exercises the HTTP consumer endpoint.
@SpringBootTest(properties = "events.listener=none")
@AutoConfigureMockMvc
@Import(InvoiceIdempotencyTest.PostgresConfig.class)
class InvoiceIdempotencyTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private InvoiceRepository invoices;
    @Autowired
    private ServiceTokenMinter tokens;

    @Test
    void repeatedCreateReturnsTheSameInvoice() throws Exception {
        UUID policyId = UUID.randomUUID();
        String body = objectMapper.writeValueAsString(
                new InvoiceRequest(policyId, new BigDecimal("450.00"), "USD"));

        JsonNode first = postInvoice(body, policyId);
        JsonNode second = postInvoice(body, policyId);

        assertThat(second.get("invoiceId").asText()).isEqualTo(first.get("invoiceId").asText());
        assertThat(invoices.findAll().stream()
                .filter(invoice -> invoice.getPolicyId().equals(policyId)).count())
                .isEqualTo(1);
        assertThat(invoices.findByPolicyId(policyId).orElseThrow().getStatus().name())
                .isEqualTo("PENDING");
    }

    @Test
    void policyActivatedEventConfirmsTheInvoice() throws Exception {
        UUID policyId = UUID.randomUUID();
        postInvoice(objectMapper.writeValueAsString(
                new InvoiceRequest(policyId, new BigDecimal("450.00"), "USD")), policyId);

        EventEnvelope envelope = new EventEnvelope(UUID.randomUUID(), "PolicyActivated",
                objectMapper.valueToTree(new PolicyActivated(
                        policyId, "customer-1", new BigDecimal("450.00"), Instant.now())),
                Instant.now());

        sendEvent(envelope);

        assertThat(invoices.findByPolicyId(policyId).orElseThrow().getStatus().name())
                .isEqualTo("CONFIRMED");
    }

    private JsonNode postInvoice(String body, UUID policyId) throws Exception {
        String response = mvc.perform(post("/internal/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("billing-service"))
                        .header("Idempotency-Key", "policy-" + policyId)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(response);
    }

    private void sendEvent(EventEnvelope envelope) throws Exception {
        mvc.perform(post("/internal/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("billing-service"))
                        .content(objectMapper.writeValueAsString(envelope)))
                .andExpect(status().isOk());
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
