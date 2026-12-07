package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.apache.kafka.clients.consumer.Consumer;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.kafka.core.DefaultKafkaConsumerFactory;
import org.springframework.kafka.test.EmbeddedKafkaBroker;
import org.springframework.kafka.test.context.EmbeddedKafka;
import org.springframework.kafka.test.utils.KafkaTestUtils;

import javax.sql.DataSource;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * The relay's Kafka transport: the envelope lands on the configured topic, keyed
 * by {@code eventId} so consumers can deduplicate and ordering per entity is
 * preserved.
 */
@SpringBootTest(properties = {
        "outbox.relay-enabled=false",
        "outbox.transport=kafka",
        "outbox.topic=policy-events",
        "spring.kafka.producer.key-serializer=org.apache.kafka.common.serialization.StringSerializer",
        "spring.kafka.producer.value-serializer=org.springframework.kafka.support.serializer.JsonSerializer"
})
@EmbeddedKafka(partitions = 1, topics = "policy-events",
        bootstrapServersProperty = "spring.kafka.bootstrap-servers")
@Import(KafkaEventTransportTest.PostgresConfig.class)
class KafkaEventTransportTest {

    @Autowired
    private KafkaEventTransport transport;
    @Autowired
    private EmbeddedKafkaBroker broker;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void envelopeIsPublishedToTheTopicKeyedByEventId() throws Exception {
        UUID policyId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        EventEnvelope envelope = new EventEnvelope(eventId, "PolicyActivated",
                objectMapper.readTree("{\"policyId\":\"" + policyId + "\",\"customerId\":\"C-1\"}"),
                Instant.now());

        Map<String, Object> props = KafkaTestUtils.consumerProps("transport-test", "false", broker);
        props.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        try (Consumer<String, String> consumer = new DefaultKafkaConsumerFactory<>(
                props, new StringDeserializer(), new StringDeserializer()).createConsumer()) {
            consumer.subscribe(List.of("policy-events"));

            transport.publish(envelope);

            ConsumerRecord<String, String> record =
                    KafkaTestUtils.getSingleRecord(consumer, "policy-events", Duration.ofSeconds(20));

            assertThat(record.key()).isEqualTo(eventId.toString());
            EventEnvelope received = objectMapper.readValue(record.value(), EventEnvelope.class);
            assertThat(received.eventId()).isEqualTo(eventId);
            assertThat(received.type()).isEqualTo("PolicyActivated");
            assertThat(received.payload().get("policyId").asText()).isEqualTo(policyId.toString());
        }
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
