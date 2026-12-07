package com.acme.insurance.billing.event;

import com.acme.insurance.contracts.EventEnvelope;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

/**
 * Kafka consumer for policy events.
 *
 * <p>This is where at-least-once delivery meets idempotency. The broker can
 * redeliver a record (a rebalanced consumer, a producer retry after a timeout,
 * a relay row sent twice). {@link InvoiceEventProcessor} inserts the
 * {@code eventId} into {@code processed_events} in the same transaction as the
 * effect, so the second delivery collides on the primary key, the transaction
 * rolls back, and the duplicate is acknowledged without being applied twice.</p>
 *
 * <p>Other exceptions are left to the container's error handler, which retries
 * and then logs a recoverable failure — better than silently skipping an event
 * a transient bug could have handled.</p>
 */
@Component
@ConditionalOnProperty(prefix = "events", name = "listener", havingValue = "kafka", matchIfMissing = true)
public class PolicyEventKafkaListener {

    private static final Logger log = LoggerFactory.getLogger(PolicyEventKafkaListener.class);

    private final InvoiceEventProcessor processor;
    private final ObjectMapper objectMapper;

    public PolicyEventKafkaListener(InvoiceEventProcessor processor, ObjectMapper objectMapper) {
        this.processor = processor;
        this.objectMapper = objectMapper;
    }

    @KafkaListener(
            topics = "${events.topic:policy-events}",
            groupId = "${spring.application.name}")
    public void onEvent(String json) {
        EventEnvelope envelope = read(json);
        try {
            if (!processor.handle(envelope)) {
                log.info("Duplicate delivery of event {} ignored", envelope.eventId());
            }
        } catch (DataIntegrityViolationException concurrentDuplicate) {
            log.info("Duplicate delivery of event {} ignored", envelope.eventId());
        }
    }

    private EventEnvelope read(String json) {
        try {
            return objectMapper.readValue(json, EventEnvelope.class);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Unreadable event payload", e);
        }
    }
}
