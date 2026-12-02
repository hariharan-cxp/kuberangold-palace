-- Optional password sign-in and a basic profile (name, email) for Palace customers.
-- Mobile OTP stays the way an account is created and recovered.
ALTER TABLE palace.customer
    ADD COLUMN password_hash text,
    ADD COLUMN full_name text,
    ADD COLUMN email text,
    ADD COLUMN failed_password_attempts integer NOT NULL DEFAULT 0,
    ADD COLUMN password_locked_until timestamptz,
    ADD COLUMN password_changed_at timestamptz;
CREATE UNIQUE INDEX customer_email_unique ON palace.customer (lower(email)) WHERE email IS NOT NULL;

-- Sessions created by a verified OTP may set or replace the password for ten minutes.
ALTER TABLE palace.customer_session ADD COLUMN otp_verified_at timestamptz;
