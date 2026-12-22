-- The audit log: one row for every change made through the app, and for every
-- sign-in, failed sign-in and sign-out. Rows are only ever added. The triggers
-- below refuse any update, delete or truncate, so not even the server (or an
-- administrator) can change or remove history.

create table audit_log (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  -- Who did it. There is deliberately no foreign key to users: removing a team
  -- member would otherwise try to update their old entries (on delete set
  -- null), which the triggers refuse. The name and role are copied instead,
  -- so an entry still says who acted after that person is removed.
  actor_id    uuid,
  actor_name  text not null,
  actor_role  text,
  action      text not null check (action in ('create', 'update', 'delete', 'archive', 'sign_in', 'sign_in_failed', 'sign_out')),
  area        text not null,
  record_id   text,
  summary     text not null,
  -- What changed, as [{ "field": "Eggs", "from": "400", "to": "412" }]: only
  -- "to" for something added, only "from" for something deleted.
  changes     jsonb
);

create index audit_log_occurred_at_idx on audit_log (occurred_at desc, id desc);
create index audit_log_actor_idx on audit_log (actor_id, occurred_at desc);

-- No policies: Supabase's public API cannot read or write the table; only the
-- server, which connects as the database owner, can.
alter table audit_log enable row level security;

create function audit_log_append_only() returns trigger
  language plpgsql
as $$
begin
  raise exception 'The audit log cannot be changed or deleted.';
end;
$$;

create trigger audit_log_no_update_or_delete
  before update or delete on audit_log
  for each row execute function audit_log_append_only();

create trigger audit_log_no_truncate
  before truncate on audit_log
  for each statement execute function audit_log_append_only();
