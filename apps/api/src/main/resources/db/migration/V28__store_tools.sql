-- Shipping: an optional area name on each delivery PIN code ("Coimbatore – RS Puram"), and a history entry for renaming it.
alter table palace.delivery_pin add column area text not null default '' check (length(area) <= 80);
alter table palace.delivery_pin_event drop constraint delivery_pin_event_event_type_check;
alter table palace.delivery_pin_event add constraint delivery_pin_event_event_type_check
    check (event_type in ('created', 'fee_changed', 'activated', 'deactivated', 'updated', 'area_changed'));

-- Store settings: free delivery above an order amount (blank = off, so delivery fees stay as they are), and the customer
-- contact details shown in the storefront footer (blank ones are left out).
insert into palace.palace_setting (key) values
    ('delivery.free_above'), ('store.support_phone'), ('store.whatsapp'), ('store.support_email'), ('store.hours');
