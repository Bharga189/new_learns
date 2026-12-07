package com.acme.insurance.billing;

import com.acme.insurance.contracts.InvoiceRequest;
import com.acme.insurance.serviceauth.ServiceAuthProperties;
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
import java.time.Clock;
import java.time.Duration;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * {@code /internal/**} is the service-to-service surface: it must reject
 * anonymous callers and accept only a token addressed to billing-service.
 */
@SpringBootTest(properties = "events.listener=none")
@AutoConfigureMockMvc
@Import(InternalApiSecurityTest.PostgresConfig.class)
class InternalApiSecurityTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ServiceTokenMinter tokens;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void anonymousCallerIsRejected() throws Exception {
        mvc.perform(post("/internal/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isUnauthorized())
                .andExpect(header().exists("WWW-Authenticate"));
    }

    @Test
    void tokenMintedForThisServiceIsAccepted() throws Exception {
        mvc.perform(post("/internal/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("billing-service"))
                        .content(body()))
                .andExpect(status().isOk());
    }

    @Test
    void tokenMintedForAnotherServiceIsRejected() throws Exception {
        // Same key, same issuer, wrong audience: the token was made for claims.
        mvc.perform(post("/internal/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("claims-service"))
                        .content(body()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() throws Exception {
        ServiceTokenMinter forger = new ServiceTokenMinter(
                new ServiceAuthProperties("attacker-secret-0123456789abcdef0123456789",
                        "https://auth.acme.example/saga-demo", Duration.ofMinutes(5)),
                "policy-service", Clock.systemUTC());

        mvc.perform(post("/internal/invoices")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", forger.bearerHeader("billing-service"))
                        .content(body()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerFacingReadStaysOpen() throws Exception {
        // 404 (no such invoice) rather than 401: the public surface is unchanged.
        mvc.perform(get("/api/invoices/{policyId}", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    private String body() throws Exception {
        return objectMapper.writeValueAsString(
                new InvoiceRequest(UUID.randomUUID(), new BigDecimal("99.00"), "USD"));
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
