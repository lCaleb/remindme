ALTER TABLE remindme.operations
 ADD COLUMN target_account_id uuid GENERATED ALWAYS AS (nullif(data->>'targetAccountId','')::uuid) STORED,
 ADD COLUMN target_included_adjustment_id uuid GENERATED ALWAYS AS (nullif(data->>'targetIncludedInAdjustmentId','')::uuid) STORED,
 ADD CONSTRAINT operations_target_owner FOREIGN KEY(owner_id,target_account_id) REFERENCES remindme.accounts(owner_id,id),
 ADD CONSTRAINT operations_target_adjustment_owner FOREIGN KEY(owner_id,target_included_adjustment_id) REFERENCES remindme.operations(owner_id,id);
