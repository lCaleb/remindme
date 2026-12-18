-- Foundation only: no seeds, no writes to neon_auth, no financial payments yet.
CREATE SCHEMA remindme;
REVOKE ALL ON SCHEMA remindme FROM PUBLIC;

-- Unconstrained numeric plus scale check rejects fractional cents instead of rounding.
CREATE DOMAIN remindme.cop_amount AS numeric
  CHECK (VALUE >= 0 AND VALUE <= 10000000000 AND scale(VALUE) <= 2);

CREATE TABLE remindme.workspaces (
  owner_id text PRIMARY KEY CHECK (length(owner_id) BETWEEN 1 AND 128),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE remindme.accounts (
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  id uuid NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60 AND name = btrim(name)),
  kind text NOT NULL CHECK (kind IN ('bank', 'wallet', 'cash')),
  currency text NOT NULL DEFAULT 'COP' CHECK (currency = 'COP'),
  balance remindme.cop_amount NOT NULL DEFAULT 0,
  updated_on date NOT NULL,
  reconciled boolean NOT NULL DEFAULT false,
  PRIMARY KEY (owner_id, id)
);
CREATE UNIQUE INDEX accounts_owner_name ON remindme.accounts(owner_id, lower(name));

CREATE TABLE remindme.categories (
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  id uuid NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 60 AND name = btrim(name)),
  PRIMARY KEY (owner_id, id)
);
CREATE UNIQUE INDEX categories_owner_name ON remindme.categories(owner_id, lower(name));

CREATE TABLE remindme.commitment_types (
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  id uuid NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 50 AND name = btrim(name)),
  PRIMARY KEY (owner_id, id)
);
CREATE UNIQUE INDEX commitment_types_owner_name ON remindme.commitment_types(owner_id, lower(name));

CREATE TABLE remindme.counterparties (
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  id uuid NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80 AND name = btrim(name)),
  bank text NOT NULL DEFAULT '' CHECK (length(bank) <= 100),
  reference text NOT NULL DEFAULT '' CHECK (length(reference) <= 200),
  notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
  PRIMARY KEY (owner_id, id)
);

CREATE TABLE remindme.audit_events (
  owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
  id uuid NOT NULL,
  entity_id uuid NOT NULL,
  event_type text NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, id),
  UNIQUE (owner_id, revision)
);

CREATE TABLE remindme.command_receipts (
  owner_id text NOT NULL,
  id uuid NOT NULL,
  request_hash text NOT NULL CHECK (request_hash ~ '^[0-9a-f]{64}$'),
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, id),
  FOREIGN KEY (owner_id, id) REFERENCES remindme.audit_events(owner_id, id)
);

-- The backend sets this context locally after verifying the Neon session.
DO $policies$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY['workspaces','accounts','categories','commitment_types','counterparties','audit_events','command_receipts'] LOOP
    EXECUTE format('ALTER TABLE remindme.%I ENABLE ROW LEVEL SECURITY', relation);
    EXECUTE format('ALTER TABLE remindme.%I FORCE ROW LEVEL SECURITY', relation);
    EXECUTE format(
      'CREATE POLICY owner_only ON remindme.%I USING (owner_id = nullif(current_setting(''app.user_id'', true), '''')) WITH CHECK (owner_id = nullif(current_setting(''app.user_id'', true), ''''))', relation);
  END LOOP;
END
$policies$;

GRANT USAGE ON SCHEMA remindme TO remindme_runtime;
GRANT USAGE ON TYPE remindme.cop_amount TO remindme_runtime;
GRANT SELECT, INSERT, UPDATE ON remindme.workspaces, remindme.accounts, remindme.categories,
  remindme.commitment_types, remindme.counterparties TO remindme_runtime;
GRANT SELECT, INSERT ON remindme.audit_events, remindme.command_receipts TO remindme_runtime;
