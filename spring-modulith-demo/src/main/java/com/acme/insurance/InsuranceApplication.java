package com.acme.insurance;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * One deployable, one datasource, three modules: {@code policy}, {@code billing} and
 * {@code claims}. The seams between them are declared in each module's {@code package-info}
 * and checked by {@code ModularityTests}.
 */
@EnableAsync
@SpringBootApplication
public class InsuranceApplication {

    public static void main(String[] args) {
        SpringApplication.run(InsuranceApplication.class, args);
    }
}
