-- A bag belongs to exactly one owner: a signed-in customer or a guest token (stored as a hash).
CREATE TABLE palace.bag (
    id uuid PRIMARY KEY,
    customer_id uuid UNIQUE REFERENCES palace.customer(id),
    guest_token_hash text UNIQUE,
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK ((customer_id IS NULL) <> (guest_token_hash IS NULL))
);
CREATE TABLE palace.bag_line (
    bag_id uuid NOT NULL REFERENCES palace.bag(id) ON DELETE CASCADE,
    sku text NOT NULL REFERENCES palace.variant(sku),
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 5),
    added_unit_price numeric(14,2) NOT NULL,
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (bag_id, sku)
);
