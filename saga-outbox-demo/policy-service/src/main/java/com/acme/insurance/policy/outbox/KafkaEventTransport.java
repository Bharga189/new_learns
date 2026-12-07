package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.util.concurrent.TimeUnit;

/**
 * Publishes the envelope to a Kafka topic.
 *
 * <p>The relay only needs a synchronous yes/no answer, so {@code send().get()}
 * blocks until the broker acks (or the timeout expires). That keeps the outbox
 * transaction semantics simple: a row is marked SENT only when the broker
 * confirmed the write, otherwise the relay records the failure, backs off and
 * tries again.</p>
 *
 * <p>{@code eventId} is the record key, so all events for one entity land in the
 * same partition and keep their order. Delivery is still at-least-once: a
 * timeout after the broker actually persisted the record means the row is sent
 * again, and consumers deduplicate on {@code eventId}.</p>
 */
@Component
@ConditionalOnProperty(prefix = "outbox", name = "transport", havingValue = "kafka", matchIfMissing = true)
public class KafkaEventTransport implements EventTransport {

    private static final long ACK_TIMEOUT_SECONDS = 10;

    private final KafkaTemplate<String, Object> kafka;
    private final OutboxProperties properties;

    public KafkaEventTransport(KafkaTemplate<String, Object> kafka, OutboxProperties properties) {
        this.kafka = kafka;
        this.properties = properties;
    }

    @Override
    public void publish(EventEnvelope envelope) {
        try {
            kafka.send(properties.topic(), envelope.eventId().toString(), envelope)
                    .get(ACK_TIMEOUT_SECONDS, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while publishing to Kafka", e);
        } catch (Exception e) {
            Throwable cause = e.getCause() == null ? e : e.getCause();
            throw new IllegalStateException("Kafka publish failed: " + cause.getMessage(), cause);
        }
    }
}
