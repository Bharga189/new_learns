\connect insurance_claims

CREATE TABLE claims (
    id UUID PRIMARY KEY,
    claim_number VARCHAR(40) NOT NULL UNIQUE,
    policy_id UUID NOT NULL,
    customer_id UUID NOT NULL,
    amount NUMERIC(14, 2) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    incident_date DATE NOT NULL,
    filed_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Submitted', 'UnderReview', 'Approved', 'Rejected', 'Paid')),
    reviewer_note VARCHAR(2000)
);

CREATE INDEX idx_claims_policy_id ON claims (policy_id);
CREATE INDEX idx_claims_customer_id ON claims (customer_id);
CREATE INDEX idx_claims_status ON claims (status);

INSERT INTO claims (id, claim_number, policy_id, customer_id, amount, description, incident_date, filed_date, status, reviewer_note) VALUES
('33333333-3333-3333-3333-333333333331', 'CLM-1001', '22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 3200.00, 'Front bumper damage after minor collision.', CURRENT_DATE - 14, CURRENT_DATE - 12, 'UnderReview', NULL),
('33333333-3333-3333-3333-333333333332', 'CLM-1002', '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111112', 8500.00, 'Water damage in basement due to pipe burst.', CURRENT_DATE - 32, CURRENT_DATE - 30, 'Approved', 'Approved after inspection. Payment scheduled.'),
('33333333-3333-3333-3333-333333333333', 'CLM-1003', '22222222-2222-2222-2222-222222222224', '11111111-1111-1111-1111-111111111115', 1200.00, 'Emergency room visit for a fractured wrist.', CURRENT_DATE - 8, CURRENT_DATE - 7, 'Submitted', NULL),
('33333333-3333-3333-3333-333333333334', 'CLM-1004', '22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111113', 50000.00, 'Critical illness diagnosis claim.', CURRENT_DATE - 60, CURRENT_DATE - 58, 'Paid', NULL),
('33333333-3333-3333-3333-333333333335', 'CLM-1005', '22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 700.00, 'Windshield chip repair.', CURRENT_DATE - 45, CURRENT_DATE - 44, 'Rejected', 'Repair invoice missing. Please resubmit with documents.');
