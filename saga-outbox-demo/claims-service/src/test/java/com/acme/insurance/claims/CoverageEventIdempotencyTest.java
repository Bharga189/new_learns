package com.acme.insurance.claims;

import com.acme.insurance.claims.domain.CoverageRepository;
import com.acme.insurance.claims.event.ProcessedEventRepository;
import com.acme.insurance.contracts.CoverageRequest;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.PolicyActivated;
import com.acme.insurance.serviceauth.ServiceTokenMinter;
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
@Import(CoverageEventIdempotencyTest.PostgresConfig.class)
class CoverageEventIdempotencyTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper objectMapper;
    @Autowired
    private CoverageRepository coverages;
    @Autowired
    private ProcessedEventRepository processedEvents;
    @Autowired
    private ServiceTokenMinter tokens;

    @Test
    void duplicateDeliveryIsIgnored() throws Exception {
        UUID policyId = UUID.randomUUID();

        mvc.perform(post("/internal/coverages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("claims-service"))
                        .content(objectMapper.writeValueAsString(
                                new CoverageRequest(policyId, new BigDecimal("2000.00")))))
                .andExpect(status().isOk());

        UUID eventId = UUID.randomUUID();
        EventEnvelope envelope = new EventEnvelope(eventId, "PolicyActivated",
                objectMapper.valueToTree(new PolicyActivated(
                        policyId, "customer-1", new BigDecimal("2000.00"), Instant.now())),
                Instant.now());

        deliver(envelope);
        deliver(envelope); // at-least-once: the same envelope arrives twice

        assertThat(coverages.findByPolicyId(policyId).orElseThrow().getStatus().name())
                .isEqualTo("ACTIVE");
        assertThat(processedEvents.count()).isEqualTo(1);
    }

    private void deliver(EventEnvelope envelope) throws Exception {
        mvc.perform(post("/internal/events")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("claims-service"))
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
