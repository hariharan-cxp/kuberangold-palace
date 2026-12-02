-- Staff workspace redesign: collections can be switched off (hidden from the storefront) without deleting them.
ALTER TABLE palace.collection ADD COLUMN active boolean NOT NULL DEFAULT true;
