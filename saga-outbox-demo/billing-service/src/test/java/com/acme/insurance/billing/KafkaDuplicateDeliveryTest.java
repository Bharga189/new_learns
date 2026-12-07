package com.acme.insurance.billing;

import ch.qos.logback.classic.Logger;
import ch.qos.logback.classic.spi.ILoggingEvent;
import ch.qos.logback.core.read.ListAppender;
import com.acme.insurance.billing.domain.InvoiceRepository;
import com.acme.insurance.billing.domain.InvoiceService;
import com.acme.insurance.billing.event.PolicyEventKafkaListener;
import com.acme.insurance.billing.event.ProcessedEventRepository;
import com.acme.insurance.contracts.EventEnvelope;
import com.acme.insurance.contracts.InvoiceRequest;
import com.acme.insurance.contracts.PolicyActivated;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.Test;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.test.context.EmbeddedKafka;

import javax.sql.DataSource;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.fail;

/**
 * Kafka is at-least-once, so the same record can be delivered twice. The test
 * pushes the same envelope twice and checks the effect was applied once.
 */
@SpringBootTest(properties = {
        "spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer",
        "spring.kafka.producer.value-serializer=org.springframework.kafka.support.serializer.JsonSerializer"
})
@EmbeddedKafka(partitions = 1, topics = "policy-events",
        bootstrapServersProperty = "spring.kafka.bootstrap-servers")
@Import(KafkaDuplicateDeliveryTest.PostgresConfig.class)
class KafkaDuplicateDeliveryTest {

    @Autowired
    private KafkaTemplate<String, Object> kafka;
    @Autowired
    private InvoiceService invoices;
    @Autowired
    private InvoiceRepository invoiceRepository;
    @Autowired
    private ProcessedEventRepository processedEvents;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void redeliveredRecordIsAppliedOnce() throws Exception {
        UUID policyId = UUID.randomUUID();
        invoices.create(new InvoiceRequest(policyId, new BigDecimal("700.00"), "USD"));

        UUID eventId = UUID.randomUUID();
        EventEnvelope envelope = new EventEnvelope(eventId, "PolicyActivated",
                objectMapper.valueToTree(new PolicyActivated(
                        policyId, "customer-9", new BigDecimal("700.00"), Instant.now())),
                Instant.now());

        ListAppender<ILoggingEvent> appender = attachToListenerLog();

        kafka.send("policy-events", eventId.toString(), envelope).get();
        kafka.send("policy-events", eventId.toString(), envelope).get(); // duplicate delivery

        await("invoice confirmed", () -> "CONFIRMED".equals(
                invoiceRepository.findByPolicyId(policyId).orElseThrow().getStatus().name()));
        await("duplicate was detected", () -> appender.list.stream()
                .anyMatch(event -> event.getFormattedMessage().contains("Duplicate delivery of event " + eventId)));
        Thread.sleep(500); // let any extra redelivery run

        assertThat(processedEvents.count()).isEqualTo(1);
        assertThat(invoiceRepository.findByPolicyId(policyId).orElseThrow().getStatus().name())
                .isEqualTo("CONFIRMED");
        assertThat(appender.list)
                .extracting(ILoggingEvent::getFormattedMessage)
                .filteredOn(message -> message.contains("Duplicate delivery of event " + eventId))
                .hasSize(1);
    }

    private ListAppender<ILoggingEvent> attachToListenerLog() {
        Logger logger = (Logger) LoggerFactory.getLogger(PolicyEventKafkaListener.class);
        ListAppender<ILoggingEvent> appender = new ListAppender<>();
        appender.start();
        logger.addAppender(appender);
        return appender;
    }

    private void await(String what, java.util.function.BooleanSupplier condition) throws InterruptedException {
        long deadline = System.currentTimeMillis() + 30_000;
        while (System.currentTimeMillis() < deadline) {
            if (condition.getAsBoolean()) {
                return;
            }
            Thread.sleep(100);
        }
        fail("Timed out waiting for: " + what);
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
