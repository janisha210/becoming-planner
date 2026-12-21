create table public.becoming_days (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 revision integer not null default 1,
 payload jsonb not null
);
alter table public.becoming_days enable row level security;
revoke all on public.becoming_days from anon, public;
grant select,insert,update on public.becoming_days to authenticated;
create policy personal_workspace on public.becoming_days for all to authenticated
 using (owner = auth.uid()) with check (owner = auth.uid());

