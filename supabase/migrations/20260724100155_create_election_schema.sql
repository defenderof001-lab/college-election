/*
# Create Election System Schema (single-tenant, no auth)

1. Purpose
   This is a single-device college election app. There is no sign-in screen —
   the app authenticates the admin via a custom 3-level PIN/password flow stored
   in the `admin` table. All tables are therefore single-tenant and use
   `TO anon, authenticated` policies so the anon-key frontend can read/write.

2. New Tables
   - `settings` — single-row election configuration (college name, election name,
     building, instructions, status, device id, election id).
   - `admin` — single-row admin credentials (name, pin_hash, pin13_hash,
     master_password_hash, created_at).
   - `parties` — political parties (name, icon_url).
   - `candidates` — one candidate per party (name, photo_url, party_id).
   - `votes` — individual vote records (party_id, candidate_id, timestamp,
     device_hash).
   - `audit_logs` — chronological audit trail (action, detail, timestamp).
   - `merge_history` — records of data merges from other devices.

3. Security
   - RLS enabled on every table.
   - All policies use `TO anon, authenticated` with `USING (true)` / `WITH CHECK
     (true)` because this is a single-tenant app with no sign-in screen; the data
     is intentionally shared across the anon-key client.

4. Notes
   - `settings` and `admin` are designed to hold a single row each (enforced by
     a unique index on a constant `id` of 1).
   - Timestamps are stored as bigint (epoch millis) to match the existing
     TypeScript types.
*/

-- Settings table (single row)
CREATE TABLE IF NOT EXISTS settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  setup_complete boolean NOT NULL DEFAULT false,
  college_name text NOT NULL DEFAULT '',
  election_name text NOT NULL DEFAULT '',
  election_id text NOT NULL DEFAULT '',
  device_id text NOT NULL DEFAULT '',
  building_name text NOT NULL DEFAULT '',
  election_status text NOT NULL DEFAULT 'not_started',
  election_instructions text NOT NULL DEFAULT '',
  total_registered_students bigint NOT NULL DEFAULT 0,
  created_at bigint NOT NULL DEFAULT 0
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_settings" ON settings;
CREATE POLICY "anon_select_settings" ON settings FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_settings" ON settings;
CREATE POLICY "anon_insert_settings" ON settings FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_settings" ON settings;
CREATE POLICY "anon_update_settings" ON settings FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_settings" ON settings;
CREATE POLICY "anon_delete_settings" ON settings FOR DELETE
  TO anon, authenticated USING (true);

-- Admin table (single row)
CREATE TABLE IF NOT EXISTS admin (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL DEFAULT '',
  pin_hash text NOT NULL DEFAULT '',
  pin13_hash text NOT NULL DEFAULT '',
  master_password_hash text NOT NULL DEFAULT '',
  biometric_enabled boolean NOT NULL DEFAULT false,
  created_at bigint NOT NULL DEFAULT 0
);

ALTER TABLE admin ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_admin" ON admin;
CREATE POLICY "anon_select_admin" ON admin FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_admin" ON admin;
CREATE POLICY "anon_insert_admin" ON admin FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_admin" ON admin;
CREATE POLICY "anon_update_admin" ON admin FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_admin" ON admin;
CREATE POLICY "anon_delete_admin" ON admin FOR DELETE
  TO anon, authenticated USING (true);

-- Parties table
CREATE TABLE IF NOT EXISTS parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  icon_url text,
  created_at bigint NOT NULL DEFAULT 0
);

ALTER TABLE parties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_parties" ON parties;
CREATE POLICY "anon_select_parties" ON parties FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_parties" ON parties;
CREATE POLICY "anon_insert_parties" ON parties FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_parties" ON parties;
CREATE POLICY "anon_update_parties" ON parties FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_parties" ON parties;
CREATE POLICY "anon_delete_parties" ON parties FOR DELETE
  TO anon, authenticated USING (true);

-- Candidates table
CREATE TABLE IF NOT EXISTS candidates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  photo_url text NOT NULL DEFAULT '',
  party_id uuid NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  created_at bigint NOT NULL DEFAULT 0
);

ALTER TABLE candidates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_candidates" ON candidates;
CREATE POLICY "anon_select_candidates" ON candidates FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_candidates" ON candidates;
CREATE POLICY "anon_insert_candidates" ON candidates FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_candidates" ON candidates;
CREATE POLICY "anon_update_candidates" ON candidates FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_candidates" ON candidates;
CREATE POLICY "anon_delete_candidates" ON candidates FOR DELETE
  TO anon, authenticated USING (true);

-- Votes table
CREATE TABLE IF NOT EXISTS votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id uuid NOT NULL REFERENCES parties(id) ON DELETE CASCADE,
  candidate_id uuid,
  student_id text,
  timestamp bigint NOT NULL DEFAULT 0,
  device_hash text NOT NULL DEFAULT ''
);

ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_votes" ON votes;
CREATE POLICY "anon_select_votes" ON votes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_votes" ON votes;
CREATE POLICY "anon_insert_votes" ON votes FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_votes" ON votes;
CREATE POLICY "anon_delete_votes" ON votes FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_votes_party_id ON votes(party_id);

-- Audit logs table
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL,
  detail text NOT NULL DEFAULT '',
  timestamp bigint NOT NULL DEFAULT 0
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_audit" ON audit_logs;
CREATE POLICY "anon_select_audit" ON audit_logs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_audit" ON audit_logs;
CREATE POLICY "anon_insert_audit" ON audit_logs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_audit" ON audit_logs;
CREATE POLICY "anon_delete_audit" ON audit_logs FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp DESC);

-- Merge history table
CREATE TABLE IF NOT EXISTS merge_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_device_id text NOT NULL DEFAULT '',
  source_device_name text NOT NULL DEFAULT '',
  votes_imported bigint NOT NULL DEFAULT 0,
  timestamp bigint NOT NULL DEFAULT 0,
  verified boolean NOT NULL DEFAULT true
);

ALTER TABLE merge_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_merge" ON merge_history;
CREATE POLICY "anon_select_merge" ON merge_history FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_merge" ON merge_history;
CREATE POLICY "anon_insert_merge" ON merge_history FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_merge" ON merge_history;
CREATE POLICY "anon_delete_merge" ON merge_history FOR DELETE
  TO anon, authenticated USING (true);
