-- ============================================================
-- Ambulance → Healthcare DB User Migration
-- Password for all accounts: Test@1234
-- Run with: psql -U healthcare -d healthcare -f migrate-ambulance-users.sql
-- ============================================================

-- Role mapping:
--   SUPER_ADMIN   → superadmin
--   ORG_ADMIN     → admin
--   DISPATCHER    → staff
--   FLEET_MANAGER → staff
--   DRIVER        → driver
--   PARAMEDIC     → driver
--   EMT           → driver

INSERT INTO users (email, password_hash, first_name, last_name, role, phone, address, is_active, email_verified, approval_status)
VALUES
  -- Ambulance Admin Users
  ('superadmin@test.com', '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Super',  'Admin',        'superadmin', '+91-9000000001', 'Ambulance Org: City Emergency Ambulance Services | Role: Super Admin',      true, true, 'approved'),
  ('orgadmin@test.com',   '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Org',    'Admin',        'admin',      '+91-9000000002', 'Ambulance Org: City Emergency Ambulance Services | Role: Org Admin',        true, true, 'approved'),
  ('dispatcher@test.com', '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Ravi',   'Dispatcher',   'staff',      '+91-9000000003', 'Ambulance Org: City Emergency Ambulance Services | Role: Dispatcher',       true, true, 'approved'),
  ('fleetmanager@test.com','$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe','Priya',  'Fleet Manager','staff',      '+91-9000000004', 'Ambulance Org: City Emergency Ambulance Services | Role: Fleet Manager',    true, true, 'approved'),
  -- Ambulance Driver / Staff Users
  ('driver1@test.com',    '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Arjun',  'Kumar',        'driver',     '+91-9100000001', 'License: TEST-DL-001 | Vehicle: ambulance | Reg: MH-01-AA-0001 | Expiry: 2029-01-01 | City: Mumbai',  true, true, 'approved'),
  ('driver2@test.com',    '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Suresh', 'Sharma',       'driver',     '+91-9100000002', 'License: TEST-DL-002 | Vehicle: ambulance | Reg: MH-01-BB-0002 | Expiry: 2028-06-01 | City: Mumbai',  true, true, 'approved'),
  ('paramedic@test.com',  '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Priya',  'Singh',        'driver',     '+91-9100000003', 'License: TEST-PMD-001 | Vehicle: ambulance | Reg: MH-01-AA-0001 | Expiry: 2027-03-01 | City: Mumbai', true, true, 'approved'),
  ('emt@test.com',        '$2a$10$Gzw3A82YY2y1NUZuUFEEQe86k5GW/kgPbiS8KSebzGZIqNcv/GaEe', 'Rahul',  'Verma',        'driver',     '+91-9100000004', 'License: TEST-EMT-001 | Vehicle: ambulance | Reg: MH-01-CC-0003 | Expiry: 2027-09-01 | City: Mumbai', true, true, 'approved')
ON CONFLICT (email) DO UPDATE
  SET password_hash  = EXCLUDED.password_hash,
      first_name     = EXCLUDED.first_name,
      last_name      = EXCLUDED.last_name,
      role           = EXCLUDED.role,
      phone          = EXCLUDED.phone,
      address        = EXCLUDED.address,
      is_active      = EXCLUDED.is_active,
      email_verified = EXCLUDED.email_verified,
      approval_status = EXCLUDED.approval_status,
      updated_at     = CURRENT_TIMESTAMP;

-- Verify
SELECT id, email, first_name, last_name, role, is_active, approval_status
FROM users
WHERE email IN (
  'superadmin@test.com','orgadmin@test.com','dispatcher@test.com','fleetmanager@test.com',
  'driver1@test.com','driver2@test.com','paramedic@test.com','emt@test.com'
)
ORDER BY role, email;
