package com.acme.insurance.claims;

import com.acme.insurance.contracts.CoverageRequest;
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
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The claims side of the same rule: a token minted for billing-service must not
 * open coverages, even though billing holds the same signing key.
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
        mvc.perform(post("/internal/coverages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void tokenMintedForThisServiceIsAccepted() throws Exception {
        mvc.perform(post("/internal/coverages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("claims-service"))
                        .content(body()))
                .andExpect(status().isOk());
    }

    @Test
    void tokenMintedForAnotherServiceIsRejected() throws Exception {
        mvc.perform(post("/internal/coverages")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", tokens.bearerHeader("billing-service"))
                        .content(body()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void customerFacingReadStaysOpen() throws Exception {
        mvc.perform(get("/api/coverages/{policyId}", UUID.randomUUID()))
                .andExpect(status().isNotFound());
    }

    private String body() throws Exception {
        return objectMapper.writeValueAsString(
                new CoverageRequest(UUID.randomUUID(), new BigDecimal("500.00")));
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
