package com.acme.insurance.policy.outbox;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

/**
 * Relay configuration: how events travel, and how often a failing event is
 * retried before it is parked in the dead-letter state.
 */
@ConfigurationProperties(prefix = "outbox")
public record OutboxProperties(
        List<String> subscribers,
        Transport transport,
        String topic,
        int maxAttempts,
        Duration initialBackoff,
        double backoffMultiplier,
        Duration maxBackoff) {

    public OutboxProperties {
        subscribers = subscribers == null ? List.of() : List.copyOf(subscribers);
        transport = transport == null ? Transport.KAFKA : transport;
        topic = topic == null ? "policy-events" : topic;
        maxAttempts = maxAttempts <= 0 ? 5 : maxAttempts;
        initialBackoff = initialBackoff == null ? Duration.ofSeconds(1) : initialBackoff;
        backoffMultiplier = backoffMultiplier <= 0 ? 2.0 : backoffMultiplier;
        maxBackoff = maxBackoff == null ? Duration.ofMinutes(5) : maxBackoff;
    }

    public enum Transport {
        /** Publish to a Kafka topic (production path). */
        KAFKA,
        /** Fan out over HTTP to the subscribers; broker-free fallback. */
        HTTP
    }
}
