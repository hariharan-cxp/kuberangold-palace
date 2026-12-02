-- Staff choose which collections appear as product rows on the storefront homepage, and in what order (1 = first).
-- Null: the collection is not on the homepage (it still has its own page and appears in the Collections menu).
alter table palace.collection add column homepage_position integer
    check (homepage_position is null or homepage_position between 1 and 99);
