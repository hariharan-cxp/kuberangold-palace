-- Phase 4 steps 4–6: refunds to the original payment method, cancellation before dispatch, and returns
-- within 7 days of delivery with credit notes.
SET search_path TO palace;

CREATE SEQUENCE refund_reference_seq;
CREATE TABLE refund (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-REF-' || lpad(nextval('refund_reference_seq')::text, 6, '0'),
    payment_id uuid NOT NULL REFERENCES payment(id),
    order_id uuid NOT NULL REFERENCES customer_order(id),
    amount numeric(14,2) NOT NULL CHECK (amount > 0),
    -- gateway: back through the payment gateway; wallet: credited to the KuberanGold Wallet; bank_transfer: staff send it and record the UTR.
    destination text NOT NULL CHECK (destination IN ('gateway', 'wallet', 'bank_transfer')),
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed')),
    source text NOT NULL CHECK (source IN ('cancellation', 'returned_to_palace', 'return', 'late_payment')),
    return_id uuid,
    reason text NOT NULL,
    provider_reference text,
    failure_reason text,
    attempts integer NOT NULL DEFAULT 0,
    created_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    settled_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX refund_order ON refund (order_id, created_at);
CREATE INDEX refund_open ON refund (status, created_at) WHERE status <> 'succeeded';

CREATE TABLE refund_event (
    id bigserial PRIMARY KEY,
    refund_id uuid NOT NULL REFERENCES refund(id),
    type text NOT NULL,
    detail text NOT NULL DEFAULT '',
    actor text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Refunds for one payment never exceed what was paid. Failed refunds count too: they are retried, never replaced.
CREATE FUNCTION refund_within_payment() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE paid numeric; refunded numeric;
BEGIN
    SELECT amount INTO paid FROM payment WHERE id = NEW.payment_id;
    SELECT coalesce(sum(amount), 0) INTO refunded FROM refund WHERE payment_id = NEW.payment_id AND id <> NEW.id;
    IF refunded + NEW.amount > paid THEN
        RAISE EXCEPTION 'Refunds for payment % would exceed the amount paid', NEW.payment_id USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END $$;
CREATE TRIGGER refund_within_payment BEFORE INSERT OR UPDATE OF amount, payment_id ON refund FOR EACH ROW EXECUTE FUNCTION refund_within_payment();

-- The local test gateway's own record of refunds, keyed by Palace's refund reference like a real gateway's idempotency key.
CREATE TABLE test_gateway_refund (
    refund_reference text PRIMARY KEY,
    payment_reference text NOT NULL,
    amount numeric(14,2) NOT NULL,
    provider_reference text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE customer_order
    ADD COLUMN cancelled_at timestamptz,
    ADD COLUMN cancelled_by text,
    ADD COLUMN cancel_reason text;

CREATE SEQUENCE return_reference_seq;
CREATE TABLE order_return (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-RET-' || lpad(nextval('return_reference_seq')::text, 6, '0'),
    order_id uuid NOT NULL REFERENCES customer_order(id),
    status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'rejected', 'picked_up', 'received')),
    reason text NOT NULL CHECK (reason IN ('wrong_size', 'not_as_described', 'damaged', 'changed_mind', 'other')),
    note text,
    rejection_reason text,
    requested_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz,
    decided_by text REFERENCES staff(email),
    picked_up_at timestamptz,
    received_at timestamptz,
    inspected_by text REFERENCES staff(email),
    updated_at timestamptz NOT NULL DEFAULT now()
);
-- One return in progress per order at a time.
CREATE UNIQUE INDEX order_return_open ON order_return (order_id) WHERE status IN ('requested', 'approved', 'picked_up');
CREATE INDEX order_return_status ON order_return (status, requested_at);

CREATE TABLE order_return_line (
    return_id uuid NOT NULL REFERENCES order_return(id),
    sku text NOT NULL REFERENCES variant(sku),
    quantity integer NOT NULL CHECK (quantity > 0),
    unit_price numeric(14,2) NOT NULL,
    disposition text CHECK (disposition IN ('restock', 'write_off')),
    disposition_reason text,
    PRIMARY KEY (return_id, sku)
);
ALTER TABLE refund ADD CONSTRAINT refund_return FOREIGN KEY (return_id) REFERENCES order_return(id);

CREATE SEQUENCE credit_note_reference_seq;
CREATE TABLE credit_note (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    number text NOT NULL UNIQUE DEFAULT 'KP-CRN-' || lpad(nextval('credit_note_reference_seq')::text, 6, '0'),
    invoice_id uuid NOT NULL REFERENCES invoice(id),
    order_id uuid NOT NULL REFERENCES customer_order(id),
    return_id uuid UNIQUE REFERENCES order_return(id),
    issued_at timestamptz NOT NULL DEFAULT now(),
    snapshot jsonb NOT NULL
);
