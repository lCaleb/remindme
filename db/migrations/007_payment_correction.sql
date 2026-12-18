ALTER TABLE remindme.operations
 ADD COLUMN correction_root_id uuid GENERATED ALWAYS AS (nullif(data->'correction'->>'rootPaymentId','')::uuid) STORED,
 ADD COLUMN correction_cash_effect_id uuid GENERATED ALWAYS AS (nullif(data->'correction'->>'cashEffectId','')::uuid) STORED,
 ADD COLUMN correction_cash_cut_id uuid GENERATED ALWAYS AS (nullif(data->'correction'->>'cashPreservedById','')::uuid) STORED,
 ADD CONSTRAINT operations_correction_root_owner FOREIGN KEY(owner_id,correction_root_id) REFERENCES remindme.operations(owner_id,id),
 ADD CONSTRAINT operations_correction_cash_effect_owner FOREIGN KEY(owner_id,correction_cash_effect_id) REFERENCES remindme.operations(owner_id,id),
 ADD CONSTRAINT operations_correction_cash_cut_owner FOREIGN KEY(owner_id,correction_cash_cut_id) REFERENCES remindme.operations(owner_id,id);
ALTER TABLE remindme.operation_applications
 ADD COLUMN capital_preserved_by_id uuid GENERATED ALWAYS AS (nullif(data->>'capitalPreservedById','')::uuid) STORED,
 ADD CONSTRAINT applications_capital_cut_owner FOREIGN KEY(owner_id,capital_preserved_by_id) REFERENCES remindme.operations(owner_id,id);
