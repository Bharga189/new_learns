\connect insurance_policies

CREATE TABLE policies (
    id UUID PRIMARY KEY,
    policy_number VARCHAR(40) NOT NULL UNIQUE,
    customer_id UUID NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('Auto', 'Home', 'Life', 'Health', 'Travel')),
    coverage_amount NUMERIC(14, 2) NOT NULL,
    premium NUMERIC(12, 2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Active', 'Pending', 'Expired', 'Cancelled')),
    description VARCHAR(1000),
    created_at DATE NOT NULL
);

CREATE INDEX idx_policies_customer_id ON policies (customer_id);
CREATE INDEX idx_policies_status_end_date ON policies (status, end_date);

INSERT INTO policies (id, policy_number, customer_id, type, coverage_amount, premium, start_date, end_date, status, description, created_at) VALUES
('22222222-2222-2222-2222-222222222221', 'AUTO-2024-1001', '11111111-1111-1111-1111-111111111111', 'Auto', 75000.00, 142.50, CURRENT_DATE - 300, CURRENT_DATE + 65, 'Active', 'Comprehensive auto cover with roadside assistance.', CURRENT_DATE - 300),
('22222222-2222-2222-2222-222222222222', 'HOME-2024-2002', '11111111-1111-1111-1111-111111111112', 'Home', 450000.00, 210.00, CURRENT_DATE - 250, CURRENT_DATE + 20, 'Active', 'Homeowners policy including contents and liability.', CURRENT_DATE - 250),
('22222222-2222-2222-2222-222222222223', 'LIFE-2024-3003', '11111111-1111-1111-1111-111111111113', 'Life', 1000000.00, 89.99, CURRENT_DATE - 200, CURRENT_DATE + 530, 'Active', 'Term life cover with critical illness rider.', CURRENT_DATE - 200),
('22222222-2222-2222-2222-222222222224', 'HLTH-2024-4004', '11111111-1111-1111-1111-111111111115', 'Health', 200000.00, 320.00, CURRENT_DATE - 120, CURRENT_DATE + 245, 'Active', 'Family health plan with dental and optical.', CURRENT_DATE - 120),
('22222222-2222-2222-2222-222222222225', 'TRVL-2024-5005', '11111111-1111-1111-1111-111111111116', 'Travel', 50000.00, 45.00, CURRENT_DATE - 30, CURRENT_DATE + 30, 'Pending', 'Single-trip international travel cover.', CURRENT_DATE - 30),
('22222222-2222-2222-2222-222222222226', 'AUTO-2023-1006', '11111111-1111-1111-1111-111111111112', 'Auto', 60000.00, 128.00, CURRENT_DATE - 420, CURRENT_DATE - 55, 'Expired', 'Third-party auto cover.', CURRENT_DATE - 420),
('22222222-2222-2222-2222-222222222227', 'HOME-2023-2007', '11111111-1111-1111-1111-111111111114', 'Home', 380000.00, 195.00, CURRENT_DATE - 390, CURRENT_DATE - 30, 'Cancelled', 'Home policy cancelled at customer request.', CURRENT_DATE - 390),
('22222222-2222-2222-2222-222222222228', 'HLTH-2024-4008', '11111111-1111-1111-1111-111111111111', 'Health', 150000.00, 280.00, CURRENT_DATE - 60, CURRENT_DATE + 305, 'Active', 'Individual health cover with telemedicine.', CURRENT_DATE - 60);
