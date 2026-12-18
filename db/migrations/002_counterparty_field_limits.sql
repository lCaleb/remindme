-- Match the existing CounterpartFields limits; preserve applied migration checksums.
ALTER TABLE remindme.counterparties
  DROP CONSTRAINT counterparties_bank_check,
  DROP CONSTRAINT counterparties_reference_check,
  DROP CONSTRAINT counterparties_notes_check,
  ADD CONSTRAINT counterparties_bank_check CHECK (length(bank) <= 80),
  ADD CONSTRAINT counterparties_reference_check CHECK (length(reference) BETWEEN 1 AND 300 AND length(btrim(reference)) > 0),
  ADD CONSTRAINT counterparties_notes_check CHECK (length(notes) <= 300);
