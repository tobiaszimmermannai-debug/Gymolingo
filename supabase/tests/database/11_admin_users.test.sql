begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('c1c1c1c1-0000-0000-0000-000000000001', 'boss@example.com'),
  ('c1c1c1c1-0000-0000-0000-000000000002', 'mia@example.com'),
  ('c1c1c1c1-0000-0000-0000-000000000003', 'leo@example.com');
update public.profiles set display_name = 'Mia' where id = 'c1c1c1c1-0000-0000-0000-000000000002';
insert into private.app_admins (user_id) values ('c1c1c1c1-0000-0000-0000-000000000001');
insert into public.weight_entries (id, user_id, date, weight_kg) values
  (gen_random_uuid(), 'c1c1c1c1-0000-0000-0000-000000000002', current_date, 60),
  (gen_random_uuid(), 'c1c1c1c1-0000-0000-0000-000000000002', current_date - 1, 60),
  (gen_random_uuid(), 'c1c1c1c1-0000-0000-0000-000000000002', current_date - 60, 61);
insert into public.step_entries (id, user_id, date, steps) values (gen_random_uuid(), 'c1c1c1c1-0000-0000-0000-000000000002', current_date, 5000);

-- a normal user
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1c1c1c1-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is(public.is_app_admin(), false, 'normal user is no admin');
select throws_ok('select * from public.admin_users()', '42501', null, 'normal user cannot list users');
select throws_ok('select * from private.app_admins', '42501', null, 'admin list is not readable');
select throws_ok($$insert into private.app_admins (user_id) values ('c1c1c1c1-0000-0000-0000-000000000002')$$, '42501', null, 'nobody can make themselves admin');
select lives_ok($$select public.touch_last_seen()$$, 'pings');
select lives_ok($$select public.report_client('ios', true)$$, 'reports the installed app');
select lives_ok($$select public.report_client('nonsense', false)$$, 'unknown devices are ignored');
select lives_ok($$select public.report_client('ios', false)$$, 'later opened in the browser');

-- the operator
select set_config('request.jwt.claims', '{"sub":"c1c1c1c1-0000-0000-0000-000000000001","role":"authenticated"}', true);
select is(public.is_app_admin(), true, 'operator is admin');
select ok((select count(*) from public.admin_users()) >= 3, 'operator sees every account, not only friends');
select is((select u.active_days from public.admin_users() u where u.display_name = 'Mia'), 2, 'distinct days of the last 30');
select is((select u.last_client from public.admin_users() u where u.display_name = 'Mia'), 'ios', 'device');
select ok((select u.app_since from public.admin_users() u where u.display_name = 'Mia') is not null, 'stays marked as installed');
select ok((select u.last_seen_at from public.admin_users() u where u.display_name = 'Mia') > now() - interval '1 minute', 'last online');

-- "Zuletzt online" switched off counts here too
reset role;
insert into public.privacy_settings (id, user_id, share_online_status) values ('c1c1c1c1-0000-0000-0000-000000000002', 'c1c1c1c1-0000-0000-0000-000000000002', false);
set local role authenticated;
select is((select u.last_seen_at from public.admin_users() u where u.display_name = 'Mia'), null, 'hidden when switched off');
select is((select u.shares_online from public.admin_users() u where u.display_name = 'Mia'), false, 'and marked as not shared');

set local role anon;
select throws_ok('select * from public.admin_users()', '42501', null, 'not without signing in');

select * from finish();
rollback;
