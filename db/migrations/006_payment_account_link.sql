ALTER TABLE remindme.operations
 ADD COLUMN linked_payment_id uuid GENERATED ALWAYS AS (nullif(data->>'linkedPaymentId','')::uuid) STORED,
 ADD CONSTRAINT operations_linked_payment_owner FOREIGN KEY(owner_id,linked_payment_id) REFERENCES remindme.operations(owner_id,id);
CREATE UNIQUE INDEX operations_one_payment_outflow ON remindme.operations(owner_id,linked_payment_id) WHERE linked_payment_id IS NOT NULL;
