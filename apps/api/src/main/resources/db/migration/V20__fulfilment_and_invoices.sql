-- Phase 4 step 2: packing, dispatch and delivery, with tax invoices issued at dispatch.
SET search_path TO palace;

ALTER TABLE customer_order
    ADD COLUMN fulfilment_status text CHECK (fulfilment_status IN ('packing', 'packed', 'dispatched', 'in_transit', 'out_for_delivery',
        'delivered', 'delivery_failed', 'returned_to_palace')),
    ADD COLUMN packed_at timestamptz,
    ADD COLUMN packed_by text REFERENCES staff(email),
    ADD COLUMN delivered_at timestamptz,
    -- For the customer's "New update" badge: when something they can see last changed, and when they last looked.
    ADD COLUMN customer_update_at timestamptz,
    ADD COLUMN customer_seen_at timestamptz,
    DROP CONSTRAINT customer_order_release_paid,
    ADD CONSTRAINT customer_order_release_paid CHECK (released_at IS NULL OR status IN ('paid', 'cancelled'));
UPDATE customer_order SET fulfilment_status = 'packing' WHERE released_at IS NOT NULL AND status = 'paid';
CREATE INDEX customer_order_fulfilment ON customer_order (fulfilment_status, placed_at) WHERE fulfilment_status IS NOT NULL;

-- BIS hallmark unique IDs, one per piece, recorded while packing.
ALTER TABLE customer_order_line ADD COLUMN huids text[] NOT NULL DEFAULT '{}';

CREATE SEQUENCE shipment_reference_seq;
CREATE TABLE shipment (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-SHP-' || lpad(nextval('shipment_reference_seq')::text, 6, '0'),
    order_id uuid NOT NULL UNIQUE REFERENCES customer_order(id),
    carrier text NOT NULL,
    tracking_number text NOT NULL,
    tracking_url text,
    expected_by date NOT NULL,
    dispatched_at timestamptz NOT NULL DEFAULT now(),
    dispatched_by text NOT NULL REFERENCES staff(email)
);
CREATE TABLE shipment_event (
    id bigserial PRIMARY KEY,
    shipment_id uuid NOT NULL REFERENCES shipment(id),
    status text NOT NULL,
    customer_detail text NOT NULL DEFAULT '',
    staff_note text,
    actor text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE invoice_reference_seq;
CREATE TABLE invoice (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    number text NOT NULL UNIQUE DEFAULT 'KP-INV-' || lpad(nextval('invoice_reference_seq')::text, 6, '0'),
    order_id uuid NOT NULL UNIQUE REFERENCES customer_order(id),
    issued_at timestamptz NOT NULL DEFAULT now(),
    -- Frozen at issue: seller, buyer, lines and taxes never change afterwards.
    snapshot jsonb NOT NULL
);

ALTER TABLE stock_movement DROP CONSTRAINT stock_movement_kind_check;
ALTER TABLE stock_movement ADD CONSTRAINT stock_movement_kind_check
    CHECK (kind IN ('opening', 'receipt', 'adjustment', 'reserve', 'release', 'sale', 'cancel_restock', 'return_restock'));
