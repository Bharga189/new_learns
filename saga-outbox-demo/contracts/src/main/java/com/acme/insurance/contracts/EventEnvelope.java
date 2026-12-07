package com.acme.insurance.contracts;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

/**
 * Envelope used for every integration event, regardless of transport.
 *
 * <p>{@code eventId} is the idempotency key consumers deduplicate on: delivery is
 * at-least-once, so the same envelope may arrive more than once.</p>
 *
 * <p>{@code payload} is kept as a {@link JsonNode} so the envelope can carry any
 * event type and consumers can ignore types they do not know (tolerant reader).</p>
 */
public record EventEnvelope(
        UUID eventId,
        String type,
        JsonNode payload,
        Instant occurredAt) {
}
