-- Gymbuddy Update 22.12. – Nutzer-Übersicht für den Betreiber (Einstellungen → Nutzer).
-- Kann gefahrlos mehrfach ausgeführt werden. Bei leerer Datenbank stattdessen die komplette setup.sql ausführen.

-- User overview for the operator of the app ("Einstellungen → Nutzer"): who has an
-- account, since when, on which phone, last online, on how many days something was
-- logged. Never any contents (weight, meals, photos). Admins are entered by hand in the
-- SQL editor (private.app_admins), nothing in the app can change that list. Idempotent.
create table if not exists private.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.app_admins enable row level security; -- no policies: only via the functions below
revoke all on private.app_admins from public, anon, authenticated;

alter table public.profiles add column if not exists last_client text;
alter table public.profiles add column if not exists app_since timestamptz;

-- the app reports the kind of device and whether it was opened from its icon
create or replace function public.report_client(p_client text, p_installed boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  update public.profiles
  set last_client = case when p_client in ('ios', 'android', 'desktop') then p_client end,
      app_since = case when p_installed then coalesce(app_since, now()) else app_since end
  where id = auth.uid();
end $$;

create or replace function public.is_app_admin()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.app_admins a where a.user_id = auth.uid());
$$;

create or replace function public.admin_users()
returns table (user_id uuid, display_name text, username text, avatar_emoji text, created_at timestamptz,
               shares_online boolean, last_seen_at timestamptz, last_client text, app_since timestamptz, active_days int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_app_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
  select p.id, p.display_name, p.username, p.avatar_emoji, p.created_at,
         coalesce(ps.share_online_status, true),
         case when coalesce(ps.share_online_status, true) then p.last_seen_at end,
         p.last_client, p.app_since, d.days
  from public.profiles p
  left join public.privacy_settings ps on ps.user_id = p.id and not ps.deleted
  cross join lateral (
    select count(distinct e.date)::int as days
    from (
      select x.date from public.workout_sessions x where x.user_id = p.id and not x.deleted
      union all select x.date from public.cardio_sessions x where x.user_id = p.id and not x.deleted
      union all select x.date from public.meal_entries x where x.user_id = p.id and not x.deleted
      union all select x.date from public.weight_entries x where x.user_id = p.id and not x.deleted
      union all select x.date from public.step_entries x where x.user_id = p.id and not x.deleted
      union all select x.date from public.daily_checkins x where x.user_id = p.id and not x.deleted
    ) e
    where e.date > current_date - 30 and e.date <= current_date + 1
  ) d
  order by 7 desc nulls last, p.created_at desc;
end $$;

revoke execute on function public.report_client(text, boolean), public.is_app_admin(), public.admin_users() from public, anon;
grant execute on function public.report_client(text, boolean), public.is_app_admin(), public.admin_users() to authenticated;

-- schema version marker: lets the deploy check see which updates are installed
create or replace function public.gymolingo_schema()
returns int
language sql immutable set search_path = '' as $$ select 2026122201 $$;
grant execute on function public.gymolingo_schema() to anon, authenticated;

-- Zum Schluss: dein eigenes Konto freischalten. E-Mail eintragen, mit der du in der App angemeldet bist.
insert into private.app_admins (user_id)
select id from auth.users where lower(email) = lower('DEINE-EMAIL-HIER')
on conflict do nothing;

-- Kontrolle: alle Nutzer, bei dir muss in der Spalte "betreiber" true stehen.
select p.display_name as name, u.email, p.created_at::date as seit, p.last_seen_at as zuletzt_online,
       exists (select 1 from private.app_admins a where a.user_id = p.id) as betreiber
from public.profiles p join auth.users u on u.id = p.id
order by p.last_seen_at desc nulls last;
