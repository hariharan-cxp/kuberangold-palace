-- Automatic SKUs: KGP-<category code>-<product number>-<size>, for example KGP-RNG-0042-12.
-- Each category gets a short code; each product gets a number from one running sequence the first time a SKU is made
-- for it, and keeps it, so all of a product's sizes share it. Existing SKUs are not renamed.

alter table palace.category add column sku_code text unique check (sku_code ~ '^[A-Z0-9]{2,6}$');

update palace.category c set sku_code = v.code
from (values ('rings', 'RNG'), ('earrings', 'EAR'), ('jhumkas', 'JHM'), ('necklaces', 'NCK'), ('chokers', 'CHK'),
             ('pendants', 'PND'), ('chains', 'CHN'), ('bangles', 'BNG'), ('bracelets', 'BRC'), ('nosepins', 'NSP')) as v(slug, code)
where c.slug = v.slug;
-- Other categories get a code from the API the first time one of their products needs a SKU.

alter table palace.product add column sku_number integer unique check (sku_number > 0);

create sequence palace.product_sku_number_seq start with 1;
