package com.acme.insurance.policy.outbox;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.Map;

/**
 * Relay configuration: how events travel, and how often a failing event is
 * retried before it is parked in the dead-letter state.
 *
 * <p>{@code subscribers} is keyed by service name rather than a plain URL list,
 * because each HTTP delivery has to be addressed to that service: the token it
 * carries is minted for exactly one audience.</p>
 */
@ConfigurationProperties(prefix = "outbox")
public record OutboxProperties(
        Map<String, String> subscribers,
        Transport transport,
        String topic,
        int maxAttempts,
        Duration initialBackoff,
        double backoffMultiplier,
        Duration maxBackoff) {

    public OutboxProperties {
        subscribers = subscribers == null ? Map.of() : Map.copyOf(subscribers);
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
