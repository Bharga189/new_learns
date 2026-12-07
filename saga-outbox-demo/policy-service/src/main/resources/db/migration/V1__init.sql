CREATE TABLE policies (
    id              UUID PRIMARY KEY,
    customer_id     VARCHAR(255)  NOT NULL,
    coverage_amount NUMERIC(12, 2) NOT NULL,
    status          VARCHAR(20)   NOT NULL,
    created_at      TIMESTAMPTZ   NOT NULL,
    updated_at      TIMESTAMPTZ   NOT NULL
);

CREATE TABLE saga_instances (
    id          UUID PRIMARY KEY,
    policy_id   UUID          NOT NULL UNIQUE REFERENCES policies (id),
    state       VARCHAR(20)   NOT NULL,
    step        VARCHAR(50)   NOT NULL,
    last_error  VARCHAR(1000),
    updated_at  TIMESTAMPTZ   NOT NULL
);

CREATE TABLE outbox_events (
    id          UUID PRIMARY KEY,
    event_type  VARCHAR(100) NOT NULL,
    payload     TEXT         NOT NULL,
    status      VARCHAR(20)  NOT NULL,
    attempts    INTEGER      NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ  NOT NULL,
    sent_at     TIMESTAMPTZ,
    last_error  VARCHAR(1000)
);

-- Supports the relay's "oldest pending first" claim query.
CREATE INDEX idx_outbox_pending ON outbox_events (status, created_at);
