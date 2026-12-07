-- Retry scheduling: a row is only claimable once next_attempt_at has passed.
-- Existing rows become immediately claimable.
ALTER TABLE outbox_events
    ADD COLUMN next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ADD COLUMN failed_at       TIMESTAMPTZ;

-- status now also carries the dead-letter value FAILED (no CHECK constraint to widen).

-- The relay orders by due time, so the claim index follows the same shape.
DROP INDEX IF EXISTS idx_outbox_pending;
CREATE INDEX idx_outbox_due ON outbox_events (status, next_attempt_at);

-- Finding dead letters is an operator query; keep it cheap.
CREATE INDEX idx_outbox_failed ON outbox_events (failed_at)
    WHERE status = 'FAILED';
