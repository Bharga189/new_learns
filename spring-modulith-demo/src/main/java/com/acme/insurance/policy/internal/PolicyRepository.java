package com.acme.insurance.policy.internal;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

interface PolicyRepository extends JpaRepository<Policy, UUID> {
}
