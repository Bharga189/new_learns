package com.acme.insurance.serviceauth;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

/**
 * Signature and issuer checks only prove the token came from the same trust
 * domain. The audience check is what stops a token minted for one service from
 * being replayed against another.
 */
public class ServiceAudienceValidator implements OAuth2TokenValidator<Jwt> {

    private final String serviceName;

    public ServiceAudienceValidator(String serviceName) {
        this.serviceName = serviceName;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        if (token.getAudience().contains(serviceName)) {
            return OAuth2TokenValidatorResult.success();
        }
        return OAuth2TokenValidatorResult.failure(new OAuth2Error(
                "invalid_token",
                "Token audience " + token.getAudience() + " does not include " + serviceName,
                null));
    }
}
