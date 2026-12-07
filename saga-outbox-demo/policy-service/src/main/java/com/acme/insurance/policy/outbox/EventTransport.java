package com.acme.insurance.policy.outbox;

import com.acme.insurance.contracts.EventEnvelope;

/**
 * The outbox does not care how events travel. Swap this implementation for a
 * Kafka producer and nothing else in the service changes.
 */
public interface EventTransport {

    /**
     * Delivers the envelope to all subscribers.
     *
     * @throws RuntimeException when delivery fails; the relay will retry later
     */
    void publish(EventEnvelope envelope);
}
