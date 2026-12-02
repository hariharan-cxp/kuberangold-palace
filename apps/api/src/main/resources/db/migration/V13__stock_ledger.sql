-- Stock receipts from vendors and a movement for every change to a SKU's stock.
-- variant.stock stays the current count; each change writes one stock_movement in the same transaction.
SET search_path TO palace;

CREATE SEQUENCE stock_receipt_reference_seq;
CREATE TABLE stock_receipt (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-GRN-' || lpad(nextval('stock_receipt_reference_seq')::text, 6, '0'),
    vendor_id uuid NOT NULL REFERENCES vendor(id),
    supplier_reference text NOT NULL,
    received_on date NOT NULL,
    notes text NOT NULL DEFAULT '',
    created_by text NOT NULL REFERENCES staff(email),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX stock_receipt_supplier_unique ON stock_receipt (vendor_id, lower(supplier_reference));

CREATE TABLE stock_receipt_line (
    receipt_id uuid NOT NULL REFERENCES stock_receipt(id),
    sku text NOT NULL REFERENCES variant(sku),
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 100000),
    unit_cost numeric(14,2) CHECK (unit_cost >= 0),
    PRIMARY KEY (receipt_id, sku)
);

CREATE TABLE stock_movement (
    id bigserial PRIMARY KEY,
    sku text NOT NULL REFERENCES variant(sku),
    change integer NOT NULL CHECK (change <> 0 OR kind = 'opening'),
    stock_after integer NOT NULL CHECK (stock_after >= 0),
    kind text NOT NULL CHECK (kind IN ('opening', 'receipt', 'adjustment', 'reserve', 'release', 'sale')),
    reference text,
    reason text NOT NULL,
    actor text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_movement_sku ON stock_movement (sku, id DESC);

INSERT INTO stock_movement (sku, change, stock_after, kind, reason, actor)
SELECT sku, stock, stock, 'opening', 'Stock when the stock history started', 'system' FROM variant;
