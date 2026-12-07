package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Polls the outbox and publishes pending events.
 *
 * <p>Runs on a single scheduled thread. In a multi-instance deployment this
 * would use {@code SELECT ... FOR UPDATE SKIP LOCKED} or a leader election so
 * only one instance relays; the transport is at-least-once either way.</p>
 */
@Component
@ConditionalOnProperty(prefix = "outbox", name = "relay-enabled", havingValue = "true", matchIfMissing = true)
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);

    private final OutboxRepository outbox;
    private final EventTransport transport;
    private final ObjectMapper objectMapper;

    public OutboxRelay(OutboxRepository outbox, EventTransport transport, ObjectMapper objectMapper) {
        this.outbox = outbox;
        this.transport = transport;
        this.objectMapper = objectMapper;
    }

    @Scheduled(fixedDelayString = "${outbox.relay-interval-ms:1000}")
    @Transactional
    public void publishPending() {
        List<OutboxEvent> batch =
                outbox.findTop20ByStatusOrderByCreatedAtAsc(OutboxStatus.PENDING);
        if (batch.isEmpty()) {
            return;
        }
        for (OutboxEvent event : batch) {
            try {
                JsonNode payload = objectMapper.readTree(event.getPayload());
                transport.publish(new EventEnvelope(
                        event.getId(), event.getEventType(), payload, event.getCreatedAt()));
                event.markSent();
                log.info("Outbox {} ({}) published", event.getId(), event.getEventType());
            } catch (Exception e) {
                event.recordFailure(e.getMessage());
                log.warn("Outbox {} ({}) delivery failed, attempt {}: {}",
                        event.getId(), event.getEventType(), event.getAttempts(), e.getMessage());
            }
        }
    }
}
