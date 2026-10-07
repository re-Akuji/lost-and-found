-- ── seed.sql ──────────────────────────────────────────────────────────────────
-- Sample data for local development.
-- Run AFTER schema.sql has been applied.

USE lost_and_found;

-- ── Users (passwords are bcrypt hashes of 'Password1!') ───────────────────────
INSERT IGNORE INTO users (name, email, password) VALUES
    ('Alice Reyes',   'alice@example.com',  '$2a$10$EIXiW5LqAaGxR3mCz.qJGOvJ/93Jz6S8U9v8KvFjkH2p4lB3OqXqm'),
    ('Bob Santos',    'bob@example.com',    '$2a$10$EIXiW5LqAaGxR3mCz.qJGOvJ/93Jz6S8U9v8KvFjkH2p4lB3OqXqm'),
    ('Clara Mendoza', 'clara@example.com',  '$2a$10$EIXiW5LqAaGxR3mCz.qJGOvJ/93Jz6S8U9v8KvFjkH2p4lB3OqXqm');

-- ── Reports ───────────────────────────────────────────────────────────────────
INSERT IGNORE INTO reports (type, name, category, description, location, date, email, phone, status) VALUES
    ('lost',  'Black Leather Wallet',    'accessories', 'Contains IDs and cash. Black bifold wallet with a small scratch on the front.',               'SM Mall of Asia, Pasay',    '2026-09-20', 'alice@example.com', '+63 912 345 6789', 'active'),
    ('found', 'Samsung Galaxy S23',      'electronics', 'Found a Samsung phone near the food court. Screen protector cracked on one corner.',          'Robinsons Galleria, QC',    '2026-09-22', 'bob@example.com',   NULL,               'active'),
    ('lost',  'Blue Umbrella',           'other',       'Collapsible blue umbrella with a floral pattern handle. Left on a jeepney heading to Cubao.', 'EDSA-Cubao Bus Stop',       '2026-09-25', 'alice@example.com', NULL,               'active'),
    ('found', 'Student ID – UP Diliman', 'documents',   'Found on the library steps. Name on card partially visible.',                                  'UP Diliman Main Library',   '2026-09-26', 'clara@example.com', '+63 917 000 1111', 'active'),
    ('lost',  'AirPods Pro (2nd gen)',   'electronics', 'White AirPods Pro in a white case. Case has a small blue sticker on the back.',               'Coffee Bean, BGC Taguig',   '2026-09-27', 'bob@example.com',   NULL,               'active'),
    ('found', 'Red Adidas Jacket',       'clothing',    'Size M red Adidas track jacket left on a seat. No name inside.',                              'LRT-2 Santolan Station',    '2026-09-28', 'alice@example.com', NULL,               'active');
