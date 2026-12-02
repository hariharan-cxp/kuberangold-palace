-- Release for packing: staff hand a paid order to fulfilment (Phase 4 adds packing and dispatch states).
SET search_path TO palace;

ALTER TABLE customer_order
    ADD COLUMN released_at timestamptz,
    ADD COLUMN released_by text REFERENCES staff(email),
    ADD COLUMN release_note text,
    ADD CONSTRAINT customer_order_release_paid CHECK (released_at IS NULL OR status = 'paid');
CREATE INDEX customer_order_ready ON customer_order (placed_at) WHERE status = 'paid' AND released_at IS NULL;
