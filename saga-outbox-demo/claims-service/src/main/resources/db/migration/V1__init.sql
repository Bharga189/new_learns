CREATE TABLE coverages (
    id               UUID PRIMARY KEY,
    policy_id        UUID           NOT NULL UNIQUE,
    coverage_amount  NUMERIC(12, 2) NOT NULL,
    status           VARCHAR(20)    NOT NULL,
    created_at       TIMESTAMPTZ    NOT NULL
);

CREATE TABLE processed_events (
    event_id      UUID PRIMARY KEY,
    processed_at  TIMESTAMPTZ NOT NULL
);
