alter policy personal_workspace on public.becoming_days using (owner=(select auth.uid())) with check (owner=(select auth.uid()));
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table public.alert_settings(id int primary key, token uuid default gen_random_uuid(), keys jsonb, feed jsonb default '[]', checked timestamptz);
create table public.alert_devices(endpoint text primary key, owner uuid references auth.users on delete cascade, subscription jsonb, seen text[] default '{}');
alter table public.alert_settings enable row level security;
alter table public.alert_devices enable row level security;
revoke all on public.alert_settings,public.alert_devices from anon,authenticated,public;
grant select,insert,update,delete on public.alert_settings,public.alert_devices to service_role;
insert into public.alert_settings(id) values(1);
create function public.poll_internships() returns void language sql security definer set search_path='' as $$
select net.http_post(url:='https://YOUR_PROJECT_REF.supabase.co/functions/v1/intern-alert',headers:=jsonb_build_object('Content-Type','application/json','x-schedule',token),body:='{}'::jsonb,timeout_milliseconds:=45000) from public.alert_settings where id=1;
$$;
revoke execute on function public.poll_internships() from public,anon,authenticated;
select cron.schedule('intern-feed','12 * * * *','select public.poll_internships()');

