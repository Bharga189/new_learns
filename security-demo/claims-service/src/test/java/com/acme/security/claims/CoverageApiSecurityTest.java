package com.acme.security.claims;

import com.acme.security.claims.domain.CoverageStore;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The negative cases are the point of this test: no token, wrong role, missing scope, and the
 * right role on the wrong record. Those four are where real authorization regressions show up.
 */
@SpringBootTest
@AutoConfigureMockMvc
class CoverageApiSecurityTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    CoverageStore coverages;

    @BeforeEach
    void resetData() {
        coverages.reset();
    }

    @Test
    void anonymousIsRejectedWith401() throws Exception {
        mvc.perform(get("/api/coverages"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void viewerSeesOnlyTheirOwnRegion() throws Exception {
        mvc.perform(get("/api/coverages").with(viewer("EU")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].holder").value("Ada Lovelace"));
    }

    @Test
    void aViewerCannotApproveEvenWithTheRightRegion() throws Exception {
        mvc.perform(post("/api/coverages/{id}/approve", CoverageStore.EU_COVERAGE).with(viewer("EU")))
                .andExpect(status().isForbidden());
    }

    @Test
    void adjusterCannotApproveARecordInAnotherRegion() throws Exception {
        // Same role and scope as the successful case, different record: 403, not 404.
        mvc.perform(post("/api/coverages/{id}/approve", CoverageStore.US_COVERAGE).with(adjuster("EU")))
                .andExpect(status().isForbidden());
    }

    @Test
    void adjusterApprovesARecordInTheirRegion() throws Exception {
        mvc.perform(post("/api/coverages/{id}/approve", CoverageStore.EU_COVERAGE).with(adjuster("EU")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));
    }

    @Test
    void settlingAboveTheAdjusterLimitIsForbidden() throws Exception {
        coverages.save(coverages.find(CoverageStore.EU_COVERAGE).orElseThrow().approve());

        mvc.perform(post("/api/coverages/{id}/settle", CoverageStore.EU_COVERAGE)
                        .param("amount", "60000").with(adjuster("EU")))
                .andExpect(status().isForbidden());
    }

    @Test
    void settlingWithinTheLimitIsAllowedOnceApproved() throws Exception {
        coverages.save(coverages.find(CoverageStore.EU_COVERAGE).orElseThrow().approve());

        mvc.perform(post("/api/coverages/{id}/settle", CoverageStore.EU_COVERAGE)
                        .param("amount", "1200").with(adjuster("EU")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SETTLED"));
    }

    @Test
    void aUserTokenCannotCallTheInternalServiceEndpoint() throws Exception {
        mvc.perform(get("/internal/coverages/{id}/eligibility", CoverageStore.EU_COVERAGE).with(adjuster("EU")))
                .andExpect(status().isForbidden());
    }

    @Test
    void aServiceTokenNeedsTheNarrowScopeToo() throws Exception {
        mvc.perform(get("/internal/coverages/{id}/eligibility", CoverageStore.EU_COVERAGE)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_SERVICE"))))
                .andExpect(status().isForbidden());

        mvc.perform(get("/internal/coverages/{id}/eligibility", CoverageStore.EU_COVERAGE)
                        .with(jwt().authorities(
                                new SimpleGrantedAuthority("ROLE_SERVICE"),
                                new SimpleGrantedAuthority("SCOPE_coverages.read"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.eligible").value(true));
    }

    private static RequestPostProcessor viewer(String region) {
        return jwt()
                .jwt(token -> token.claim("region", region).subject("viewer"))
                .authorities(new SimpleGrantedAuthority("ROLE_CLAIMS_VIEWER"),
                        new SimpleGrantedAuthority("SCOPE_claims.read"));
    }

    private static RequestPostProcessor adjuster(String region) {
        return jwt()
                .jwt(token -> token.claim("region", region).subject("adjuster"))
                .authorities(new SimpleGrantedAuthority("ROLE_CLAIMS_ADJUSTER"),
                        new SimpleGrantedAuthority("SCOPE_claims.read"),
                        new SimpleGrantedAuthority("SCOPE_claims.approve"),
                        new SimpleGrantedAuthority("SCOPE_claims.settle"));
    }
}
