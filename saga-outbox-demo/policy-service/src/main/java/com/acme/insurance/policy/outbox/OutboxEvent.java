package com.acme.insurance.policy.outbox;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

/**
 * A row in this table is written in the SAME transaction as the state change
 * it describes. A relay then publishes it, so the event cannot be lost between
 * "commit policy" and "send to broker".
 *
 * <p>A failing event is retried with exponential backoff ({@code nextAttemptAt})
 * until {@code attempts} reaches the configured maximum; then it becomes
 * {@link OutboxStatus#FAILED}, the dead-letter state.</p>
 */
@Entity
@Table(name = "outbox_events")
public class OutboxEvent {

    @Id
    private UUID id;

    @Column(name = "event_type", nullable = false, length = 100)
    private String eventType;

    // text, not @Lob: on PostgreSQL a @Lob String maps to a large-object OID,
    // which would not match a regular text column.
    @Column(nullable = false, columnDefinition = "text")
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private OutboxStatus status;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    /** Earliest moment this row may be published again; drives the backoff. */
    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;

    @Column(name = "sent_at")
    private Instant sentAt;

    /** When the event was dead-lettered. */
    @Column(name = "failed_at")
    private Instant failedAt;

    @Column(name = "last_error", length = 1000)
    private String lastError;

    protected OutboxEvent() {
        // for JPA
    }

    private OutboxEvent(String eventType, String payload) {
        this.id = UUID.randomUUID();
        this.eventType = eventType;
        this.payload = payload;
        this.status = OutboxStatus.PENDING;
        this.attempts = 0;
        this.createdAt = Instant.now();
        this.nextAttemptAt = this.createdAt;
    }

    public static OutboxEvent pending(String eventType, String payload) {
        return new OutboxEvent(eventType, payload);
    }

    public void markSent() {
        this.status = OutboxStatus.SENT;
        this.sentAt = Instant.now();
        this.lastError = null;
    }

    /** Records a failed attempt and parks the row until {@code retryAt}. */
    public void scheduleRetry(Instant retryAt, String error) {
        this.attempts++;
        this.nextAttemptAt = retryAt;
        this.lastError = truncate(error);
    }

    /**
     * Gives up: the row stays in the table for inspection but the relay will
     * never pick it up again.
     */
    public void deadLetter(String error) {
        this.attempts++;
        this.status = OutboxStatus.FAILED;
        this.failedAt = Instant.now();
        this.lastError = truncate(error);
    }

    private static String truncate(String value) {
        if (value == null || value.length() <= 1000) {
            return value;
        }
        return value.substring(0, 1000);
    }

    public UUID getId() {
        return id;
    }

    public String getEventType() {
        return eventType;
    }

    public String getPayload() {
        return payload;
    }

    public OutboxStatus getStatus() {
        return status;
    }

    public int getAttempts() {
        return attempts;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getNextAttemptAt() {
        return nextAttemptAt;
    }

    public Instant getSentAt() {
        return sentAt;
    }

    public Instant getFailedAt() {
        return failedAt;
    }

    public String getLastError() {
        return lastError;
    }
}
