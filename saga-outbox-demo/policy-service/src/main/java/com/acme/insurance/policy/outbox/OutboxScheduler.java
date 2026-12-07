package com.acme.insurance.policy.outbox;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Triggers the relay on a fixed delay. Kept separate from {@link OutboxRelay}
 * so tests can call the relay directly with scheduling switched off.
 */
@Component
@ConditionalOnProperty(prefix = "outbox", name = "relay-enabled", havingValue = "true", matchIfMissing = true)
public class OutboxScheduler {

    private final OutboxRelay relay;

    public OutboxScheduler(OutboxRelay relay) {
        this.relay = relay;
    }

    @Scheduled(fixedDelayString = "${outbox.relay-interval-ms:1000}")
    public void tick() {
        relay.publishPending();
    }
}
