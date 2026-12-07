package com.acme.insurance;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.modulith.docs.Documenter;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The test that makes the architecture enforceable: it fails the build when a module imports
 * a type from another module's internal packages, introduces a cycle, or reaches a module it
 * did not declare in {@code allowedDependencies}.
 */
class ModularityTests {

    static final ApplicationModules MODULES = ApplicationModules.of(InsuranceApplication.class);

    @Test
    void moduleBoundariesAreRespected() {
        MODULES.verify();
    }

    @Test
    void exactlyThreeModulesAreDetected() {
        assertThat(MODULES.stream().map(module -> module.getName()))
                .containsExactlyInAnyOrder("policy", "billing", "claims");
    }

    @Test
    void documentationIsGeneratedFromTheModuleModel() {
        new Documenter(MODULES).writeDocumentation();
    }
}
