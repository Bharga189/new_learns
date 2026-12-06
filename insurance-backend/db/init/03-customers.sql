\connect insurance_customers

CREATE TABLE customers (
    id UUID PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone VARCHAR(40),
    address VARCHAR(500),
    date_of_birth DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Active', 'Inactive')),
    created_at DATE NOT NULL
);

INSERT INTO customers (id, first_name, last_name, email, phone, address, date_of_birth, status, created_at) VALUES
('11111111-1111-1111-1111-111111111111', 'Aarav', 'Sharma', 'aarav.sharma@example.com', '+1 415 555 0101', '12 Market Street, San Francisco, CA', '1986-04-12', 'Active', CURRENT_DATE - 420),
('11111111-1111-1111-1111-111111111112', 'Maya', 'Patel', 'maya.patel@example.com', '+1 415 555 0102', '88 Cedar Lane, Oakland, CA', '1992-09-03', 'Active', CURRENT_DATE - 310),
('11111111-1111-1111-1111-111111111113', 'Daniel', 'Brooks', 'daniel.brooks@example.com', '+1 415 555 0103', '5 Hillside Road, San Jose, CA', '1979-12-21', 'Active', CURRENT_DATE - 260),
('11111111-1111-1111-1111-111111111114', 'Sofia', 'Lopez', 'sofia.lopez@example.com', '+1 415 555 0104', '301 Bay Avenue, Berkeley, CA', '1995-06-18', 'Inactive', CURRENT_DATE - 180),
('11111111-1111-1111-1111-111111111115', 'Ethan', 'Wong', 'ethan.wong@example.com', '+1 415 555 0105', '77 Pine Street, San Mateo, CA', '1988-02-09', 'Active', CURRENT_DATE - 90),
('11111111-1111-1111-1111-111111111116', 'Amara', 'Okafor', 'amara.okafor@example.com', '+1 415 555 0106', '19 Lakeview Drive, Fremont, CA', '1990-11-30', 'Active', CURRENT_DATE - 45);
