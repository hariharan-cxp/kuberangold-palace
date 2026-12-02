-- Staff roles and permissions, staff team details, and KP reference numbers for staff and customers.
SET search_path TO palace;

CREATE TABLE staff_role (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    is_admin boolean NOT NULL DEFAULT false,
    seed_key text UNIQUE,
    permissions text[] NOT NULL DEFAULT '{}',
    default_permissions text[],
    updated_by text REFERENCES staff(email),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX staff_role_name_unique ON staff_role (lower(name));
CREATE UNIQUE INDEX staff_role_one_admin ON staff_role (is_admin) WHERE is_admin;

CREATE TABLE staff_role_event (
    id bigserial PRIMARY KEY,
    role_id uuid NOT NULL REFERENCES staff_role(id) ON DELETE CASCADE,
    role_name text NOT NULL,
    type text NOT NULL CHECK (type IN ('created', 'updated', 'reset', 'deleted')),
    permissions text[] NOT NULL,
    reason text NOT NULL,
    staff_email text REFERENCES staff(email),
    created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO staff_role (name, description, is_admin, seed_key, permissions, default_permissions) VALUES
    ('Admin', 'Every permission. Cannot be edited or deleted.', true, 'admin', '{}', '{}'),
    ('Catalog manager', 'Products, collections, prices and stock.', false, 'catalog-manager',
        '{catalog.manage,stock.adjust}', '{catalog.manage,stock.adjust}'),
    ('Inventory & vendors', 'Vendors, stock receipts and stock levels.', false, 'inventory-vendors',
        '{stock.adjust,stock.receive,vendors.manage,vendors.cost.view}', '{stock.adjust,stock.receive,vendors.manage,vendors.cost.view}'),
    ('Accounts', 'Orders and payment approval.', false, 'accounts',
        '{orders.view,orders.release,payments.approve,customers.view,vendors.cost.view}', '{orders.view,orders.release,payments.approve,customers.view,vendors.cost.view}'),
    ('Store / fulfilment', 'Orders, release for packing, and delivery PIN codes.', false, 'store-fulfilment',
        '{orders.view,orders.release,shipping.manage}', '{orders.view,orders.release,shipping.manage}'),
    ('Customer support', 'Customers and orders, with masked mobile numbers.', false, 'customer-support',
        '{orders.view,customers.view}', '{orders.view,customers.view}');

CREATE SEQUENCE staff_reference_seq;
ALTER TABLE staff
    ADD COLUMN reference text,
    ADD COLUMN full_name text,
    ADD COLUMN role_id uuid REFERENCES staff_role(id),
    ADD COLUMN active boolean NOT NULL DEFAULT true,
    ADD COLUMN must_change_password boolean NOT NULL DEFAULT false,
    ADD COLUMN created_by text,
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now();
UPDATE staff SET reference = 'KP-STF-' || lpad(nextval('staff_reference_seq')::text, 3, '0'),
    role_id = (SELECT id FROM staff_role WHERE is_admin), created_by = 'existing account';
ALTER TABLE staff
    ALTER COLUMN reference SET NOT NULL,
    ALTER COLUMN reference SET DEFAULT 'KP-STF-' || lpad(nextval('staff_reference_seq')::text, 3, '0'),
    ALTER COLUMN role_id SET NOT NULL,
    ADD CONSTRAINT staff_reference_unique UNIQUE (reference);

CREATE TABLE staff_event (
    id bigserial PRIMARY KEY,
    staff_email text NOT NULL REFERENCES staff(email),
    type text NOT NULL CHECK (type IN ('created', 'role_changed', 'deactivated', 'reactivated', 'password_reset', 'password_changed')),
    detail text NOT NULL DEFAULT '',
    actor text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE SEQUENCE customer_reference_seq;
ALTER TABLE customer ADD COLUMN reference text;
UPDATE customer c SET reference = numbered.ref FROM (
    SELECT id, 'KP-CUS-' || lpad(nextval('customer_reference_seq')::text, 6, '0') AS ref
    FROM (SELECT id FROM customer ORDER BY created_at, id) ordered
) numbered WHERE numbered.id = c.id;
ALTER TABLE customer
    ALTER COLUMN reference SET NOT NULL,
    ALTER COLUMN reference SET DEFAULT 'KP-CUS-' || lpad(nextval('customer_reference_seq')::text, 6, '0'),
    ADD CONSTRAINT customer_reference_unique UNIQUE (reference);
