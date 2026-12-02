-- Serviceable delivery PIN codes. '*' is the optional rule for all other PIN codes.
CREATE TABLE palace.delivery_pin (
    pin varchar(6) PRIMARY KEY CHECK (pin = '*' OR pin ~ '^[1-9][0-9]{5}$'),
    fee numeric(14,2) NOT NULL CHECK (fee >= 0),
    active boolean NOT NULL,
    version integer NOT NULL DEFAULT 1,
    updated_by text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);
-- Append-only history written in the same transaction as each change.
CREATE TABLE palace.delivery_pin_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    pin varchar(6) NOT NULL REFERENCES palace.delivery_pin(pin),
    event_type text NOT NULL CHECK (event_type IN ('created', 'fee_changed', 'activated', 'deactivated', 'updated')),
    previous_fee numeric(14,2),
    fee numeric(14,2) NOT NULL,
    active boolean NOT NULL,
    reason text NOT NULL,
    staff_email text NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX delivery_pin_event_recent ON palace.delivery_pin_event(pin, id DESC);
