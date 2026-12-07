package com.acme.insurance.claims.event;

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
 * Kafka consumer for policy events. Its own consumer group means claims gets
 * every record independently of billing, and redelivery is deduplicated by the
 * {@code processed_events} primary key, exactly as on the HTTP path.
 */
@Component
@ConditionalOnProperty(prefix = "events", name = "listener", havingValue = "kafka", matchIfMissing = true)
public class PolicyEventKafkaListener {

    private static final Logger log = LoggerFactory.getLogger(PolicyEventKafkaListener.class);

    private final CoverageEventProcessor processor;
    private final ObjectMapper objectMapper;

    public PolicyEventKafkaListener(CoverageEventProcessor processor, ObjectMapper objectMapper) {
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
