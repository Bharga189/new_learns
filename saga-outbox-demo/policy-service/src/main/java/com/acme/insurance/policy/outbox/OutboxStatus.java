package com.acme.insurance.policy.outbox;

public enum OutboxStatus {
    /** Waiting to be published, or scheduled for another attempt after a failure. */
    PENDING,
    SENT,
    /**
     * Dead letter: the event exhausted its attempts and will not be retried by
     * the relay. Kept, not deleted, so it can be inspected and replayed by hand.
     */
    FAILED
}
