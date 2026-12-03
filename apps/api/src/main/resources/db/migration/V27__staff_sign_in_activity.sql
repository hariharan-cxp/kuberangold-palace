-- When each staff member last signed in, and when each session started, for Team → member.
alter table palace.staff add column last_signed_in_at timestamptz;
alter table palace.staff_session add column created_at timestamptz not null default now();

-- Two more things Team records: a name correction and signing someone out of every device.
alter table palace.staff_event drop constraint staff_event_type_check;
alter table palace.staff_event add constraint staff_event_type_check check (type in
    ('created', 'role_changed', 'deactivated', 'reactivated', 'password_reset', 'password_changed', 'renamed', 'signed_out'));
