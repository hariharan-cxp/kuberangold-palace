-- Suppliers Palace buys stock from. Vendors are deactivated, never deleted, so receipts keep their source.
SET search_path TO palace;

CREATE SEQUENCE vendor_reference_seq;
CREATE TABLE vendor (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    reference text NOT NULL UNIQUE DEFAULT 'KP-VEN-' || lpad(nextval('vendor_reference_seq')::text, 4, '0'),
    name text NOT NULL,
    gstin text,
    contact_person text,
    phone text,
    email text,
    city text,
    notes text NOT NULL DEFAULT '',
    active boolean NOT NULL DEFAULT true,
    version integer NOT NULL DEFAULT 1,
    created_by text NOT NULL REFERENCES staff(email),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_by text NOT NULL REFERENCES staff(email),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX vendor_name_unique ON vendor (lower(name));
CREATE UNIQUE INDEX vendor_gstin_unique ON vendor (gstin) WHERE gstin IS NOT NULL;

CREATE TABLE vendor_event (
    id bigserial PRIMARY KEY,
    vendor_id uuid NOT NULL REFERENCES vendor(id),
    type text NOT NULL CHECK (type IN ('created', 'updated', 'deactivated', 'reactivated')),
    snapshot jsonb NOT NULL,
    staff_email text NOT NULL REFERENCES staff(email),
    created_at timestamptz NOT NULL DEFAULT now()
);
