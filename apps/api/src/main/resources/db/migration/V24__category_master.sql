-- Categories master in the staff workspace: staff add and rename categories, give each an optional photo for the storefront
-- (otherwise a product photo is used), a display order, and an Active switch. Existing categories stay active with no order.
ALTER TABLE palace.category
    ADD COLUMN image text,
    ADD COLUMN image_alt text,
    ADD COLUMN position integer CHECK (position IS NULL OR position BETWEEN 1 AND 99),
    ADD COLUMN active boolean NOT NULL DEFAULT true;

-- Default categories: the original seven get a photo and a display order ("Nosepins" becomes "Nose Pins"), and three common
-- ones are added. Photos are the licensed storefront images credited on /credits. Staff can change all of this in Categories.
-- Categories with no published products stay off the storefront until staff publish one.
INSERT INTO palace.category (slug, name, image, image_alt, position) VALUES
    ('rings',     'Rings',     '/images/storefront/ring-classic-solitaire.webp',    'Gold solitaire ring',              1),
    ('earrings',  'Earrings',  '/images/storefront/earrings-white-gold-bezel.webp', 'Pair of bezel-set stud earrings',  2),
    ('jhumkas',   'Jhumkas',   '/images/storefront/earrings-kangra-jhumka.webp',    'Gold jhumka earrings',             3),
    ('necklaces', 'Necklaces', '/images/storefront/necklace-gemstone-strand.webp',  'Gemstone strand necklace',         4),
    ('chokers',   'Chokers',   '/images/storefront/necklace-bead-collar.webp',      'Beaded gold collar necklace',      5),
    ('pendants',  'Pendants',  '/images/storefront/pendant-diamond-swirl.webp',     'Diamond swirl pendant',            6),
    ('chains',    'Chains',    '/images/storefront/chain-rope.webp',                'Gold rope chain',                  7),
    ('bangles',   'Bangles',   '/images/storefront/bangles-916-stack.webp',         'Stack of 916 gold bangles',        8),
    ('bracelets', 'Bracelets', '/images/storefront/bracelet-spiral.webp',           'Spiral gold bracelet',             9),
    ('nosepins',  'Nose Pins', '/images/storefront/nosepin-jhumka-ring.webp',       'Gold nose pin',                   10)
ON CONFLICT (slug) DO UPDATE SET
    name = CASE WHEN palace.category.name = 'Nosepins' THEN EXCLUDED.name ELSE palace.category.name END,
    image = coalesce(palace.category.image, EXCLUDED.image),
    image_alt = coalesce(palace.category.image_alt, EXCLUDED.image_alt),
    position = coalesce(palace.category.position, EXCLUDED.position);
