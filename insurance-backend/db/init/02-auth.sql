\connect insurance_auth

CREATE TABLE users (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'agent', 'customer'))
);

INSERT INTO users (id, name, email, password_hash, role) VALUES
('00000000-0000-0000-0000-000000000001', 'Priya Nair', 'admin@safeguard.io',
 '$2b$12$8lJMtkVPKcckdlN/8UV8XOHMHS2VNQup06GMaVgvEIZ0AN00FbRWm', 'admin'),
('00000000-0000-0000-0000-000000000002', 'Marcus Lee', 'agent@safeguard.io',
 '$2b$12$jRBXVT/IEu/xH7EO0ZqORe6hCprNITCqo6Lq5bIrr1bzFge6hQwQW', 'agent'),
('00000000-0000-0000-0000-000000000003', 'Aarav Sharma', 'customer@safeguard.io',
 '$2b$12$4V/8MJN9zYCW0sF1EIq/7eWmSjcZ679/bojXdAVtcLCTz.l2/cJQC', 'customer');
