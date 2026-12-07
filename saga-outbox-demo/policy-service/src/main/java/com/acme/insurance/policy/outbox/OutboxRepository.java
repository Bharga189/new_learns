package com.acme.insurance.policy.outbox;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface OutboxRepository extends JpaRepository<OutboxEvent, UUID> {

    /**
     * Claims a batch of due pending rows for this transaction only.
     *
     * <p>{@code FOR UPDATE} locks the rows until commit; {@code SKIP LOCKED}
     * makes a concurrent relay instance ignore them and take the next rows
     * instead of blocking. That is what allows several instances to relay
     * safely without coordinating or double-publishing.</p>
     *
     * <p>{@code next_attempt_at <= now()} is the backoff gate: a row that just
     * failed is invisible until its backoff expires.</p>
     */
    @Query(value = """
            SELECT * FROM outbox_events
            WHERE status = 'PENDING'
              AND next_attempt_at <= now()
            ORDER BY next_attempt_at, created_at
            LIMIT :batchSize
            FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    List<OutboxEvent> lockPendingBatch(@Param("batchSize") int batchSize);

    /** Dead letters, newest first, for inspection and manual replay. */
    List<OutboxEvent> findTop20ByStatusOrderByFailedAtDesc(OutboxStatus status);

    long countByStatus(OutboxStatus status);
}
