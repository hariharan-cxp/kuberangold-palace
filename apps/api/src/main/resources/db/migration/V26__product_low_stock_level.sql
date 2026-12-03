-- Each product's own low-stock level: a size is "Low" when its stock is at or below this number (0 turns the warning off).
-- Until now every product used 2, which stays the default.
alter table palace.product add column low_stock_at integer not null default 2 check (low_stock_at between 0 and 999);
