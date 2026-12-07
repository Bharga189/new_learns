package com.acme.insurance;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.JwtRequestPostProcessor;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Role checks inside the modular monolith. The same roles, the same {@code @PreAuthorize}
 * expressions, the same 401/403 answers as {@code security-demo/claims-service} — but no
 * network hop, because every check runs in this one application.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ApiSecurityTests {

    @Autowired
    MockMvc mvc;

    @Test
    void anonymousCallerIsRejectedBeforeAnyModuleRuns() throws Exception {
        mvc.perform(get("/api/policies"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void policyReaderCanListButNotCreate() throws Exception {
        mvc.perform(get("/api/policies").with(user("POLICY_READER")))
                .andExpect(status().isOk());

        mvc.perform(post("/api/policies")
                        .with(user("POLICY_READER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"holder":"Ada Lovelace","premium":1200.00}"""))
                .andExpect(status().isForbidden());
    }

    @Test
    void policyAgentCanCreate() throws Exception {
        mvc.perform(post("/api/policies")
                        .with(user("POLICY_AGENT"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"holder":"Ada Lovelace","premium":1200.00}"""))
                .andExpect(status().isOk());
    }

    @Test
    void aBillingRoleCannotReadThePolicyModule() throws Exception {
        mvc.perform(get("/api/policies").with(user("BILLING_CLERK")))
                .andExpect(status().isForbidden());
    }

    @Test
    void claimsAdjusterCanReadCoverages() throws Exception {
        mvc.perform(get("/api/coverages").with(user("CLAIMS_ADJUSTER")))
                .andExpect(status().isOk());
    }

    private static JwtRequestPostProcessor user(String role) {
        return jwt().authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }
}
