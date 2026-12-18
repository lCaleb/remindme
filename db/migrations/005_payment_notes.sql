ALTER TABLE remindme.operations DROP CONSTRAINT operations_kind_check;
ALTER TABLE remindme.operations ADD CONSTRAINT operations_kind_check
 CHECK(kind IN ('payment','payment_note','adjustment','income','expense','transfer','disbursement'));
