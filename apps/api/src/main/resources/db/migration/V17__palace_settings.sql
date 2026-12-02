-- Store settings edited by Admin in Staff → Settings, each change recorded with a reason.
-- Manual payment stays hidden from customers until it is switched on and its bank details are filled in.
SET search_path TO palace;

CREATE TABLE palace_setting (
    key text PRIMARY KEY,
    value text NOT NULL DEFAULT '',
    updated_by text REFERENCES staff(email),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE palace_setting_event (
    id bigserial PRIMARY KEY,
    key text NOT NULL REFERENCES palace_setting(key),
    previous text NOT NULL,
    value text NOT NULL,
    reason text NOT NULL,
    staff_email text NOT NULL REFERENCES staff(email),
    created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO palace_setting (key) VALUES
    ('manual_payment.enabled'), ('manual_payment.account_name'), ('manual_payment.account_number'),
    ('manual_payment.ifsc'), ('manual_payment.bank_name'), ('manual_payment.branch'), ('manual_payment.upi_id');
UPDATE palace_setting SET value = 'false' WHERE key = 'manual_payment.enabled';
