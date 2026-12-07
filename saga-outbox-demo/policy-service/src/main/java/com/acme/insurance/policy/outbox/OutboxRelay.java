package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Publishes pending outbox events.
 *
 * <p>Rows are claimed with {@code FOR UPDATE SKIP LOCKED}, so every instance of
 * this service can run its own relay: two instances never see the same row in
 * the same batch, and a busy instance never blocks a second one. Delivery is
 * still at-least-once — a crash after publishing but before commit means the
 * row is retried — which is why consumers deduplicate on {@code eventId}.</p>
 *
 * <p>The batch size bounds the work per transaction. On a very hot outbox,
 * consider a two-phase claim (short claim transaction to an IN_FLIGHT state,
 * then publish) to avoid holding row locks during slow HTTP calls.</p>
 */
@Service
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final int BATCH_SIZE = 20;

    private final OutboxRepository outbox;
    private final EventTransport transport;
    private final ObjectMapper objectMapper;

    public OutboxRelay(OutboxRepository outbox, EventTransport transport, ObjectMapper objectMapper) {
        this.outbox = outbox;
        this.transport = transport;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public void publishPending() {
        List<OutboxEvent> batch = outbox.lockPendingBatch(BATCH_SIZE);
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
