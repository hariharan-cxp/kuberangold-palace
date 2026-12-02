-- Saved delivery addresses. Removal is a soft delete so later order snapshots keep their source.
CREATE TABLE palace.customer_address (
    id uuid PRIMARY KEY,
    customer_id uuid NOT NULL REFERENCES palace.customer(id),
    full_name text NOT NULL,
    mobile text NOT NULL,
    line1 text NOT NULL,
    line2 text NOT NULL,
    landmark text,
    city text NOT NULL,
    state text NOT NULL,
    pin varchar(6) NOT NULL CHECK (pin ~ '^[1-9][0-9]{5}$'),
    is_default boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    deleted_at timestamptz
);
CREATE INDEX customer_address_owner ON palace.customer_address(customer_id) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX customer_address_one_default ON palace.customer_address(customer_id) WHERE is_default AND deleted_at IS NULL;
