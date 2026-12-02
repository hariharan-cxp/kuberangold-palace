-- Link between a Palace customer and the KuberanGold customer with the same verified mobile.
-- Palace stores only the stable KuberanGold ID, the link outcome and a display-only eligibility snapshot.
CREATE TABLE palace.customer_link (
    customer_id uuid PRIMARY KEY REFERENCES palace.customer(id),
    status text NOT NULL CHECK (status IN ('not_checked', 'linked', 'no_match', 'ineligible', 'conflict', 'retry_pending')),
    kuberangold_customer_id uuid UNIQUE,
    conflicting_customer_id uuid,
    wallet_eligible boolean,
    attempts integer NOT NULL DEFAULT 0,
    last_error text,
    checked_at timestamptz,
    next_check_at timestamptz NOT NULL DEFAULT now(),
    linked_at timestamptz
);
CREATE INDEX customer_link_status ON palace.customer_link(status);

CREATE TABLE palace.customer_link_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id uuid NOT NULL REFERENCES palace.customer(id),
    status text NOT NULL,
    kuberangold_customer_id uuid,
    detail text,
    occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX customer_link_event_recent ON palace.customer_link_event(customer_id, id DESC);
