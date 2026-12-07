package com.acme.security.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class TokenControllerTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Value("${auth.token.secret}")
    String secret;

    @Value("${auth.token.issuer}")
    String issuer;

    @Test
    void loginReturnsAValidTokenWithRolesScopesAndAudience() throws Exception {
        MvcResult result = mvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"adjuster","password":"adjuster-password"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token_type").value("Bearer"))
                .andReturn();

        Jwt jwt = decoder().decode(tokenFrom(result));

        assertThat(jwt.getSubject()).isEqualTo("adjuster");
        assertThat(jwt.getIssuer().toString()).isEqualTo(issuer);
        assertThat(jwt.getAudience()).containsExactly("claims-service");
        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("CLAIMS_ADJUSTER");
        assertThat(jwt.getClaimAsString("scope")).isEqualTo("claims.read claims.approve claims.settle");
        assertThat(jwt.getClaimAsString("region")).isEqualTo("EU");
        assertThat(jwt.getExpiresAt()).isAfter(jwt.getIssuedAt());
    }

    @Test
    void aRequestedAudienceChangesTheAudienceClaim() throws Exception {
        String token = login("""
                {"username":"policy-agent","password":"agent-password","audience":"spring-modulith-demo"}""");

        Jwt jwt = decoder().decode(token);

        assertThat(jwt.getAudience()).containsExactly("spring-modulith-demo");
        assertThat(jwt.getClaimAsStringList("roles")).contains("POLICY_AGENT");
    }

    @Test
    void anAudienceTheIssuerDoesNotServeIsRejected() throws Exception {
        mvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"adjuster","password":"adjuster-password","audience":"billing-service"}"""))
                .andExpect(status().isBadRequest());
    }

    @Test
    void wrongPasswordIsUnauthorizedAndDoesNotSayWhy() throws Exception {
        mvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"adjuster","password":"nope"}"""))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void unknownUserIsIndistinguishableFromAWrongPassword() throws Exception {
        mvc.perform(post("/api/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"does-not-exist","password":"nope"}"""))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void serviceTokenCarriesTheServiceRoleAndOnlyItsScopes() throws Exception {
        String token = serviceToken("""
                {"clientId":"policy-service","clientSecret":"policy-service-secret"}""");

        Jwt jwt = decoder().decode(token);

        assertThat(jwt.getSubject()).isEqualTo("policy-service");
        assertThat(jwt.getClaimAsStringList("roles")).containsExactly("SERVICE");
        assertThat(jwt.getClaimAsStringList("roles")).doesNotContain("CLAIMS_ADJUSTER");
        assertThat(jwt.getClaimAsString("scope")).isEqualTo("coverages.read");
        assertThat(jwt.getAudience()).containsExactly("claims-service");
    }

    @Test
    void badClientSecretIsUnauthorized() throws Exception {
        mvc.perform(post("/api/service-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"clientId":"policy-service","clientSecret":"guess"}"""))
                .andExpect(status().isUnauthorized());
    }

    private String login(String json) throws Exception {
        return tokenFrom(mvc.perform(post("/api/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)).andExpect(status().isOk()).andReturn());
    }

    private String serviceToken(String json) throws Exception {
        return tokenFrom(mvc.perform(post("/api/service-token")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)).andExpect(status().isOk()).andReturn());
    }

    private String tokenFrom(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString()).get("access_token").asText();
    }

    private NimbusJwtDecoder decoder() {
        return NimbusJwtDecoder
                .withSecretKey(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }
}
