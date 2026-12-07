package com.acme.insurance.claims.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface CoverageRepository extends JpaRepository<Coverage, UUID> {

    Optional<Coverage> findByPolicyId(UUID policyId);
}
