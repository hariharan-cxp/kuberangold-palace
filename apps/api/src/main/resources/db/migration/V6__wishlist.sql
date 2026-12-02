-- Wishlist items are products (designs), not SKUs.
CREATE TABLE palace.wishlist_item (
    customer_id uuid NOT NULL REFERENCES palace.customer(id),
    product_slug text NOT NULL REFERENCES palace.product(slug),
    added_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (customer_id, product_slug)
);
