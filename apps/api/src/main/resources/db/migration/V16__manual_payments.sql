-- Manual payment: the customer pays Palace by bank transfer or UPI and submits the transaction reference (UTR).
-- The order's items stay reserved until staff approve or reject it. A UTR can back only one live payment:
-- once rejected it may be submitted again (for example after a typo).
SET search_path TO palace;

CREATE TABLE manual_payment (
    payment_id uuid PRIMARY KEY REFERENCES payment(id),
    utr text NOT NULL,
    paid_on date NOT NULL,
    amount_entered numeric(14,2) NOT NULL CHECK (amount_entered > 0),
    paid_from text,
    submitted_at timestamptz NOT NULL DEFAULT now(),
    decision text CHECK (decision IN ('approved', 'rejected')),
    decided_by text REFERENCES staff(email),
    decided_at timestamptz,
    decision_reason text,
    amount_received numeric(14,2),
    CHECK ((decision IS NULL) = (decided_at IS NULL))
);
CREATE UNIQUE INDEX manual_payment_utr_live ON manual_payment (upper(utr)) WHERE decision IS DISTINCT FROM 'rejected';
CREATE INDEX manual_payment_awaiting ON manual_payment (submitted_at) WHERE decision IS NULL;

-- A rejected manual payment ends the order: "Payment not received".
ALTER TABLE customer_order DROP CONSTRAINT customer_order_status_check;
ALTER TABLE customer_order ADD CONSTRAINT customer_order_status_check
    CHECK (status IN ('pending_payment', 'payment_under_review', 'paid', 'payment_failed', 'payment_rejected', 'expired', 'cancelled'));
