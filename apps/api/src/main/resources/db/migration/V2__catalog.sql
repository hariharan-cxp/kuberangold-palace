SET search_path TO palace;

CREATE TABLE staff (
    email text PRIMARY KEY,
    password_hash text NOT NULL
);
CREATE TABLE staff_session (
    token_hash text PRIMARY KEY,
    email text NOT NULL REFERENCES staff(email),
    expires_at timestamptz NOT NULL
);
CREATE TABLE category (
    slug text PRIMARY KEY,
    name text NOT NULL
);
INSERT INTO category VALUES ('rings', 'Rings'), ('earrings', 'Earrings'),
    ('pendants', 'Pendants'), ('chains', 'Chains'), ('necklaces', 'Necklaces'),
    ('bangles', 'Bangles'), ('nosepins', 'Nosepins');

CREATE TABLE product (
    slug text PRIMARY KEY,
    category text NOT NULL REFERENCES category(slug),
    status text NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
    revision integer NOT NULL,
    details jsonb NOT NULL
);
CREATE INDEX product_catalog ON product(status, category);
CREATE TABLE variant (
    sku text PRIMARY KEY,
    product_slug text NOT NULL REFERENCES product(slug),
    position integer NOT NULL,
    stock integer NOT NULL CHECK (stock >= 0),
    price numeric(14,2) NOT NULL CHECK (price > 0),
    details jsonb NOT NULL
);
CREATE INDEX variant_product ON variant(product_slug, position);
CREATE TABLE collection (
    slug text PRIMARY KEY,
    name text NOT NULL,
    image text NOT NULL,
    image_alt text NOT NULL
);
CREATE TABLE collection_product (
    collection_slug text NOT NULL REFERENCES collection(slug),
    product_slug text NOT NULL REFERENCES product(slug),
    position integer NOT NULL,
    PRIMARY KEY (collection_slug, product_slug)
);
CREATE TABLE catalog_activity (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    record_slug text NOT NULL,
    actor text NOT NULL REFERENCES staff(email),
    occurred_at timestamptz NOT NULL DEFAULT now(),
    reason text NOT NULL,
    previous jsonb,
    resulting jsonb NOT NULL
);
