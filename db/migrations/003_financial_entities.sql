ALTER TABLE remindme.workspaces ADD COLUMN financial_revision integer NOT NULL DEFAULT 0 CHECK (financial_revision >= 0);
UPDATE remindme.workspaces SET financial_revision = revision;

CREATE TABLE remindme.working_state (
 owner_id text PRIMARY KEY REFERENCES remindme.workspaces(owner_id),
 forms jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(forms)='object'),
 draft jsonb,
 settings jsonb NOT NULL CHECK (jsonb_typeof(settings)='object')
);

CREATE TABLE remindme.commitments (
 owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
 id uuid NOT NULL,
 data jsonb NOT NULL CHECK (jsonb_typeof(data)='object' AND (data->>'id')::uuid=id),
 type_id uuid GENERATED ALWAYS AS (nullif(data->>'typeId','')::uuid) STORED,
 counterpart_id uuid GENERATED ALWAYS AS (nullif(data->>'counterpartId','')::uuid) STORED,
 capital remindme.cop_amount GENERATED ALWAYS AS (((data->>'capitalCents')::numeric * 0.01)::remindme.cop_amount) STORED NOT NULL,
 PRIMARY KEY(owner_id,id),
 FOREIGN KEY(owner_id,type_id) REFERENCES remindme.commitment_types(owner_id,id),
 FOREIGN KEY(owner_id,counterpart_id) REFERENCES remindme.counterparties(owner_id,id)
);
CREATE INDEX commitments_owner_type ON remindme.commitments(owner_id,type_id);
CREATE INDEX commitments_owner_counterpart ON remindme.commitments(owner_id,counterpart_id);

CREATE TABLE remindme.installments (
 owner_id text NOT NULL,
 commitment_id uuid NOT NULL,
 due_on date NOT NULL,
 data jsonb NOT NULL CHECK (jsonb_typeof(data)='object'),
 remaining remindme.cop_amount GENERATED ALWAYS AS (((data->>'remainingCents')::numeric * 0.01)::remindme.cop_amount) STORED NOT NULL,
 PRIMARY KEY(owner_id,commitment_id,due_on),
 FOREIGN KEY(owner_id,commitment_id) REFERENCES remindme.commitments(owner_id,id)
);

CREATE TABLE remindme.interest_conditions (
 owner_id text NOT NULL,
 commitment_id uuid NOT NULL,
 effective_from date NOT NULL,
 period text NOT NULL CHECK (period IN ('monthly','annual')),
 percent numeric CHECK (percent >= 0 AND percent <= 1000 AND scale(percent) <= 6),
 PRIMARY KEY(owner_id,commitment_id,effective_from),
 FOREIGN KEY(owner_id,commitment_id) REFERENCES remindme.commitments(owner_id,id)
);

CREATE TABLE remindme.operations (
 owner_id text NOT NULL REFERENCES remindme.workspaces(owner_id),
 id uuid NOT NULL,
 ordinal integer NOT NULL CHECK(ordinal >= 0),
 account_id uuid,
 financial_date date NOT NULL,
 kind text NOT NULL CHECK(kind IN ('payment','adjustment','income','expense','transfer','disbursement')),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object' AND (data->>'id')::uuid=id),
 included_adjustment_id uuid GENERATED ALWAYS AS (nullif(data->>'includedInAdjustmentId','')::uuid) STORED,
 corrects_id uuid GENERATED ALWAYS AS (nullif(data->>'correctsId','')::uuid) STORED,
 amount remindme.cop_amount GENERATED ALWAYS AS (((data->>'amountCents')::numeric * 0.01)::remindme.cop_amount) STORED NOT NULL,
 status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','corrected')),
 PRIMARY KEY(owner_id,id), UNIQUE(owner_id,ordinal),
 FOREIGN KEY(owner_id,account_id) REFERENCES remindme.accounts(owner_id,id),
 FOREIGN KEY(owner_id,included_adjustment_id) REFERENCES remindme.operations(owner_id,id),
 FOREIGN KEY(owner_id,corrects_id) REFERENCES remindme.operations(owner_id,id)
);
CREATE INDEX operations_owner_date ON remindme.operations(owner_id,financial_date);

CREATE TABLE remindme.operation_applications (
 owner_id text NOT NULL,
 operation_id uuid NOT NULL,
 commitment_id uuid NOT NULL,
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 amount remindme.cop_amount GENERATED ALWAYS AS (((data->>'amountCents')::numeric * 0.01)::remindme.cop_amount) STORED NOT NULL,
 PRIMARY KEY(owner_id,operation_id,commitment_id),
 FOREIGN KEY(owner_id,operation_id) REFERENCES remindme.operations(owner_id,id),
 FOREIGN KEY(owner_id,commitment_id) REFERENCES remindme.commitments(owner_id,id)
);

CREATE TABLE remindme.reservations (
 owner_id text NOT NULL,
 id text NOT NULL CHECK(length(id) BETWEEN 1 AND 128),
 account_id uuid NOT NULL,
 commitment_id uuid NOT NULL,
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object'),
 amount remindme.cop_amount GENERATED ALWAYS AS (((data->>'amountCents')::numeric * 0.01)::remindme.cop_amount) STORED NOT NULL,
 PRIMARY KEY(owner_id,id),
 FOREIGN KEY(owner_id,account_id) REFERENCES remindme.accounts(owner_id,id),
 FOREIGN KEY(owner_id,commitment_id) REFERENCES remindme.commitments(owner_id,id)
);

DO $policies$
DECLARE relation text;
BEGIN
 FOREACH relation IN ARRAY ARRAY['working_state','commitments','installments','interest_conditions','operations','operation_applications','reservations'] LOOP
  EXECUTE format('ALTER TABLE remindme.%I ENABLE ROW LEVEL SECURITY',relation);
  EXECUTE format('ALTER TABLE remindme.%I FORCE ROW LEVEL SECURITY',relation);
  EXECUTE format('CREATE POLICY owner_only ON remindme.%I USING(owner_id=nullif(current_setting(''app.user_id'',true),'''')) WITH CHECK(owner_id=nullif(current_setting(''app.user_id'',true),''''))',relation);
 END LOOP;
END
$policies$;
GRANT SELECT,INSERT,UPDATE ON remindme.working_state,remindme.commitments TO remindme_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON remindme.installments,remindme.interest_conditions,remindme.reservations TO remindme_runtime;
GRANT SELECT,INSERT ON remindme.operations,remindme.operation_applications TO remindme_runtime;
GRANT UPDATE(status) ON remindme.operations TO remindme_runtime;
