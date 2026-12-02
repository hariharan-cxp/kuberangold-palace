-- Customer orders. Placing an order reserves stock (stock_movement kind 'reserve'); an order that expires or is
-- cancelled releases it ('release'). Addresses and product details are copied so later edits don't change the order.
SET search_path TO palace;

CREATE SEQUENCE order_reference_seq;
CREATE TABLE customer_order (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    number text NOT NULL UNIQUE DEFAULT 'KP-ORD-' || lpad(nextval('order_reference_seq')::text, 6, '0'),
    customer_id uuid NOT NULL REFERENCES customer(id),
    quote_id uuid NOT NULL UNIQUE REFERENCES checkout_quote(id),
    status text NOT NULL CHECK (status IN ('pending_payment', 'payment_under_review', 'paid', 'payment_failed', 'expired', 'cancelled')),
    item_total numeric(14,2) NOT NULL,
    delivery_fee numeric(14,2) NOT NULL,
    tax_total numeric(14,2) NOT NULL,
    amount_payable numeric(14,2) NOT NULL CHECK (amount_payable > 0),
    prices_include_tax boolean NOT NULL,
    shipping_address jsonb NOT NULL,
    billing_address jsonb NOT NULL,
    reserved_until timestamptz,
    stock_released_at timestamptz,
    placed_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_order_customer ON customer_order (customer_id, placed_at DESC);
CREATE INDEX customer_order_due ON customer_order (reserved_until) WHERE status IN ('pending_payment', 'payment_failed');

CREATE TABLE customer_order_line (
    order_id uuid NOT NULL REFERENCES customer_order(id),
    position integer NOT NULL,
    sku text NOT NULL REFERENCES variant(sku),
    product_slug text NOT NULL,
    product_name text NOT NULL,
    variant_label text NOT NULL,
    image text,
    unit_price numeric(14,2) NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    line_total numeric(14,2) NOT NULL,
    PRIMARY KEY (order_id, position)
);

-- What happened to an order, newest last. actor is 'customer', 'system' or a staff email.
CREATE TABLE customer_order_event (
    id bigserial PRIMARY KEY,
    order_id uuid NOT NULL REFERENCES customer_order(id),
    type text NOT NULL,
    detail text NOT NULL DEFAULT '',
    actor text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_order_event_order ON customer_order_event (order_id, id);
