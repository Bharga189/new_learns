package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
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
 * <p>Failures are retried with exponential backoff and, after
 * {@code outbox.max-attempts}, moved to the dead-letter state
 * ({@link OutboxStatus#FAILED}) instead of being retried forever. A permanently
 * broken event (an unparseable payload, a topic that no longer exists) would
 * otherwise block the head of the queue for everything behind it.</p>
 *
 * <p>The batch size bounds the work per transaction. On a very hot outbox,
 * consider a two-phase claim (short claim transaction to an IN_FLIGHT state,
 * then publish) to avoid holding row locks during slow calls to the broker.</p>
 */
@Service
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final int BATCH_SIZE = 20;

    private final OutboxRepository outbox;
    private final EventTransport transport;
    private final ObjectMapper objectMapper;
    private final OutboxProperties properties;

    public OutboxRelay(OutboxRepository outbox,
                       EventTransport transport,
                       ObjectMapper objectMapper,
                       OutboxProperties properties) {
        this.outbox = outbox;
        this.transport = transport;
        this.objectMapper = objectMapper;
        this.properties = properties;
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
                onFailure(event, e);
            }
        }
    }

    private void onFailure(OutboxEvent event, Exception failure) {
        String error = describe(failure);
        int attempt = event.getAttempts() + 1;

        if (attempt >= properties.maxAttempts()) {
            event.deadLetter(error);
            log.error("Outbox {} ({}) dead-lettered after {} attempts: {}",
                    event.getId(), event.getEventType(), attempt, error);
            return;
        }

        Duration backoff = backoffFor(attempt);
        event.scheduleRetry(Instant.now().plus(backoff), error);
        log.warn("Outbox {} ({}) delivery failed (attempt {}/{}), retrying in {} ms: {}",
                event.getId(), event.getEventType(), attempt, properties.maxAttempts(),
                backoff.toMillis(), error);
    }

    /**
     * Exponential backoff: {@code initialBackoff * multiplier^(attempt-1)},
     * capped at {@code maxBackoff}. Capping matters because the multiplier
     * would otherwise push retries out to hours after a handful of failures.
     */
    Duration backoffFor(int attempt) {
        double factor = Math.pow(properties.backoffMultiplier(), Math.max(0, attempt - 1));
        long millis = (long) (properties.initialBackoff().toMillis() * factor);
        return Duration.ofMillis(Math.min(millis, properties.maxBackoff().toMillis()));
    }

    private static String describe(Exception failure) {
        String message = failure.getMessage();
        return message == null || message.isBlank() ? failure.getClass().getSimpleName() : message;
    }
}
