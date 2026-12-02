-- Phase 4 step 1: Home / Work address label (Phase 3 D5), seller details for tax invoices, and the
-- fulfilment, cancellation, returns and refunds permissions added to the seeded roles.
SET search_path TO palace;

ALTER TABLE customer_address ADD COLUMN address_type text NOT NULL DEFAULT 'home' CHECK (address_type IN ('home', 'work'));

INSERT INTO palace_setting (key, value) VALUES
    ('seller.legal_name', ''), ('seller.address', ''), ('seller.state', ''), ('seller.gstin', ''), ('seller.pan', '')
ON CONFLICT (key) DO NOTHING;

UPDATE staff_role SET
    permissions = ARRAY(SELECT DISTINCT unnest(permissions || '{orders.cancel,returns.manage,refunds.issue}'::text[]) ORDER BY 1),
    default_permissions = ARRAY(SELECT DISTINCT unnest(default_permissions || '{orders.cancel,returns.manage,refunds.issue}'::text[]) ORDER BY 1)
WHERE seed_key = 'accounts';
UPDATE staff_role SET
    permissions = ARRAY(SELECT DISTINCT unnest(permissions || '{orders.fulfil,orders.cancel,returns.manage}'::text[]) ORDER BY 1),
    default_permissions = ARRAY(SELECT DISTINCT unnest(default_permissions || '{orders.fulfil,orders.cancel,returns.manage}'::text[]) ORDER BY 1)
WHERE seed_key = 'store-fulfilment';
