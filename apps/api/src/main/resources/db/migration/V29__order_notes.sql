-- Private staff notes on an order ("customer called, wants gift wrap"). Customers never see them; notes are kept, not edited.
create table palace.order_note (
    id bigserial primary key,
    order_id uuid not null references palace.customer_order(id),
    body text not null check (length(body) between 1 and 1000),
    author text not null references palace.staff(email),
    created_at timestamptz not null default now()
);
create index order_note_order_idx on palace.order_note (order_id, id);
