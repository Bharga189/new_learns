package com.acme.insurance.policy.api;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * A fact other modules may react to. It lives in the {@code api} named interface, so it is
 * the only part of {@code policy} that {@code billing} and {@code claims} can import.
 *
 * <p>It carries the premium so consumers do not have to call back into {@code policy}; that
 * keeps the module graph acyclic and lets an event be handled after the policy transaction
 * has already committed.
 */
public record PolicyActivated(UUID policyId, String holder, BigDecimal premium) {
}
