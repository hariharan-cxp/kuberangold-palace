CREATE TABLE palace.customer (
    id uuid PRIMARY KEY,
    mobile text NOT NULL UNIQUE,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE palace.customer_otp (
    mobile text PRIMARY KEY,
    challenge_id uuid NOT NULL UNIQUE,
    code_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    resend_at timestamptz NOT NULL,
    attempts integer NOT NULL DEFAULT 0,
    used boolean NOT NULL DEFAULT false
);
CREATE TABLE palace.customer_session (
    token_hash text PRIMARY KEY,
    customer_id uuid NOT NULL REFERENCES palace.customer(id),
    expires_at timestamptz NOT NULL
);
