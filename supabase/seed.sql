-- Reset tables so the seed stays idempotent during `supabase db reset`.
TRUNCATE TABLE telemetry_events RESTART IDENTITY CASCADE;
TRUNCATE TABLE unit_commands RESTART IDENTITY CASCADE;
TRUNCATE TABLE zones RESTART IDENTITY CASCADE;
TRUNCATE TABLE watering_units RESTART IDENTITY CASCADE;
TRUNCATE TABLE properties RESTART IDENTITY CASCADE;
TRUNCATE TABLE tenants RESTART IDENTITY CASCADE;

INSERT INTO tenants (id, workos_org_id, slug, name)
VALUES
  ('7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'org_01HFMZ3X4R80ABCD123', 'green-horizon', 'Green Horizon Gardens'),
  ('2b9f1a0a-6de5-4679-a53f-39c31553378f', 'org_01HFMZ3X4R80EFGH456', 'desert-bloom', 'Desert Bloom Research');

INSERT INTO properties (id, tenant_id, name, location, timezone)
VALUES
  ('3d5ac1e2-4c87-4ad9-bba0-2f1a958c8d3a', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'Bayview Rooftop', 'San Francisco, CA', 'America/Los_Angeles'),
  ('c18f869d-88ee-4ab7-a468-edd9e3c5141a', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'Mission Greenhouse', 'San Francisco, CA', 'America/Los_Angeles'),
  ('85f97eb5-4df8-41c2-9a3a-cf55d5930f12', '2b9f1a0a-6de5-4679-a53f-39c31553378f', 'Sedona Research Site', 'Sedona, AZ', 'America/Phoenix');

INSERT INTO watering_units (id, tenant_id, property_id, label, serial_number, status, lifecycle, firmware_version, last_heartbeat_at)
VALUES
  ('e3f2e6c4-3d4b-4f07-9ff7-90e1b5fcd8a2', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', '3d5ac1e2-4c87-4ad9-bba0-2f1a958c8d3a', 'GH-NORTH-01', 'GH-001', 'watering', 'live', '1.12.0', now() - interval '2 minutes'),
  ('a0a5f49d-6b7d-43df-9df4-147a7a2b9d85', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'c18f869d-88ee-4ab7-a468-edd9e3c5141a', 'GH-SOUTH-02', NULL, 'idle', 'planned', '1.11.3', NULL),
  ('c9d819e8-0199-4ceb-86eb-e076984d4e2c', '2b9f1a0a-6de5-4679-a53f-39c31553378f', '85f97eb5-4df8-41c2-9a3a-cf55d5930f12', 'DB-UNIT-01', 'DB-001', 'alert', 'live', '1.10.1', now() - interval '45 minutes');

INSERT INTO zones (id, tenant_id, unit_id, name, flow_rate_ml_per_min, target_moisture_pct, sequence, is_active)
VALUES
  ('f4d15226-f384-4fdc-8983-7efc47d6b8f1', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'e3f2e6c4-3d4b-4f07-9ff7-90e1b5fcd8a2', 'Succulent Wall', 1200, 35, 1, true),
  ('7d0f9fb1-e205-42f3-aa95-55ce49963cf0', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'e3f2e6c4-3d4b-4f07-9ff7-90e1b5fcd8a2', 'Citrus Row', 1800, 45, 2, true),
  ('467541b5-1d0d-4e9b-84c1-9ffe5c5d1c58', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'a0a5f49d-6b7d-43df-9df4-147a7a2b9d85', 'Seedling Beds', 900, 55, 1, true),
  ('3b8d3612-dcb7-4e0f-8f79-0a52d69f9647', '2b9f1a0a-6de5-4679-a53f-39c31553378f', 'c9d819e8-0199-4ceb-86eb-e076984d4e2c', 'Mesa Test Plot', 1400, 30, 1, true);

INSERT INTO telemetry_events (id, tenant_id, unit_id, zone_id, recorded_at, moisture_pct, flow_rate_ml_per_min, voltage_mv, alert_code, payload)
VALUES
  ('725d7c1d-5006-41ac-8b4a-0ebc1d995d4a', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'e3f2e6c4-3d4b-4f07-9ff7-90e1b5fcd8a2', 'f4d15226-f384-4fdc-8983-7efc47d6b8f1', now() - interval '1 minutes', 33, 1180, 4800, NULL, '{"tempC":21.1}'::jsonb),
  ('5d5b5594-f049-4d7d-8929-90ab7e22b4ce', '2b9f1a0a-6de5-4679-a53f-39c31553378f', 'c9d819e8-0199-4ceb-86eb-e076984d4e2c', '3b8d3612-dcb7-4e0f-8f79-0a52d69f9647', now() - interval '5 minutes', 24, 1420, 4700, 'LOW_PRESSURE', '{"psi":42.5}'::jsonb);

INSERT INTO unit_commands (id, tenant_id, unit_id, sequence_number, command_type, payload, status, issued_by_user_id, issued_by_email, expires_at)
VALUES
  ('6c1c0c42-a03a-4e60-84da-4231f435bb2a', '7de1a4a4-4e5a-4c5c-913b-0f944d8c5aa1', 'e3f2e6c4-3d4b-4f07-9ff7-90e1b5fcd8a2', 101, 'START_WATERING', '{"durationMinutes":12}'::jsonb, 'sent', 'user_123', 'operator@greenhorizon.dev', now() + interval '10 minutes'),
  ('7cdaf9a0-64ec-4abf-837d-07adc507e1d4', '2b9f1a0a-6de5-4679-a53f-39c31553378f', 'c9d819e8-0199-4ceb-86eb-e076984d4e2c', 33, 'SYNC_PROFILE', '{"profileVersion":"2025.02"}'::jsonb, 'pending', 'user_789', 'lead@desertbloom.dev', now() + interval '30 minutes');
