package com.acme.insurance.policy.outbox;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * In a Kafka-based deployment this would hold the bootstrap servers and topic;
 * here it holds the HTTP subscribers acting as the broker.
 */
@ConfigurationProperties(prefix = "outbox")
public record OutboxProperties(List<String> subscribers) {

    public OutboxProperties {
        subscribers = subscribers == null ? List.of() : List.copyOf(subscribers);
    }
}
