-- Payment attempts against orders. An order can have several attempts (retry after failure); at most one
-- succeeds. Card numbers, CVVs and bank credentials are never stored: instrument is a display label only.
SET search_path TO palace;

CREATE SEQUENCE payment_reference_seq;
CREATE TABLE payment (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-PAY-' || lpad(nextval('payment_reference_seq')::text, 6, '0'),
    order_id uuid NOT NULL REFERENCES customer_order(id),
    method text NOT NULL CHECK (method IN ('upi', 'card', 'netbanking', 'wallet', 'manual')),
    status text NOT NULL CHECK (status IN ('started', 'pending', 'succeeded', 'failed', 'cancelled')),
    amount numeric(14,2) NOT NULL CHECK (amount > 0),
    provider text NOT NULL,
    provider_reference text,
    idempotency_key text NOT NULL,
    instrument text NOT NULL DEFAULT '',
    failure_reason text,
    -- While a payment is pending with the bank, the order's items stay reserved until this time (at most 24 hours).
    hold_until timestamptz,
    -- Money arrived for an order that was already paid or expired; staff must refund it.
    needs_refund boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    settled_at timestamptz,
    UNIQUE (order_id, idempotency_key)
);
CREATE INDEX payment_order ON payment (order_id, created_at DESC);
CREATE UNIQUE INDEX payment_one_success ON payment (order_id) WHERE status = 'succeeded' AND NOT needs_refund;

CREATE TABLE payment_event (
    id bigserial PRIMARY KEY,
    payment_id uuid NOT NULL REFERENCES payment(id),
    type text NOT NULL,
    detail text NOT NULL DEFAULT '',
    -- The gateway's own event id; a repeated callback with the same id is ignored.
    provider_event_id text UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payment_event_payment ON payment_event (payment_id, id);
