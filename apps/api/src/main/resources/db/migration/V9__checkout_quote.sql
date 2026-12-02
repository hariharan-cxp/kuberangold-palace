-- Server-priced checkout review. A quote is valid only while its fingerprint matches current data.
CREATE TABLE palace.checkout_quote (
    id uuid PRIMARY KEY,
    customer_id uuid NOT NULL REFERENCES palace.customer(id),
    version integer NOT NULL,
    address_id uuid NOT NULL REFERENCES palace.customer_address(id),
    pin varchar(6) NOT NULL,
    item_total numeric(14,2) NOT NULL,
    delivery_fee numeric(14,2) NOT NULL,
    tax_total numeric(14,2) NOT NULL,
    amount_payable numeric(14,2) NOT NULL,
    prices_include_tax boolean NOT NULL,
    fingerprint text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    UNIQUE (customer_id, version)
);
CREATE TABLE palace.checkout_quote_line (
    quote_id uuid NOT NULL REFERENCES palace.checkout_quote(id) ON DELETE CASCADE,
    position integer NOT NULL,
    sku text NOT NULL,
    product_slug text NOT NULL,
    product_name text NOT NULL,
    variant_label text NOT NULL,
    unit_price numeric(14,2) NOT NULL,
    quantity integer NOT NULL,
    line_total numeric(14,2) NOT NULL,
    PRIMARY KEY (quote_id, position)
);
