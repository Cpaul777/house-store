-- Test data for the local database only (`npm run dev:local`). Never load this into the live project.
-- Logins: admin / localtest and member / localtest

-- The on_auth_user_created trigger turns these into profiles.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated',
  username || '@users.sarisari.local', extensions.crypt('localtest', extensions.gen_salt('bf')), now(),
  jsonb_build_object('provider', 'email', 'providers', array['email'], 'username', username, 'role', app_role),
  '{}', now(), now(), '', '', '', ''
from (values
  ('00000000-0000-4000-8000-000000000001', 'admin', 'admin'),
  ('00000000-0000-4000-8000-000000000002', 'member', 'user')
) as u (id, username, app_role);

insert into auth.identities (user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select id, id::text, 'email', jsonb_build_object('sub', id::text, 'email', email, 'email_verified', true), now(), now(), now()
from auth.users;

insert into public.products (name, cost_centavos, price_centavos, tracks_count, stock_count, in_stock, updated_by) values
  ('Test Sardines 155g', 2100, 2500, true, 12, null, '00000000-0000-4000-8000-000000000001'),
  ('Test Instant Noodles', 1200, 1500, true, 2, null, '00000000-0000-4000-8000-000000000001'),
  ('Test Candy (no cost)', null, 100, true, 0, null, '00000000-0000-4000-8000-000000000001'),
  ('Test Cigarettes', 14000, 16000, false, null, true, '00000000-0000-4000-8000-000000000001');

insert into public.customers (name, note, created_by) values
  ('Test Suki One', 'Local test data', '00000000-0000-4000-8000-000000000001'),
  ('Test Suki Two', null, '00000000-0000-4000-8000-000000000001');

insert into public.utang_entries (customer_id, kind, amount_centavos, note, created_by)
select c.id, e.kind, e.amount, e.note, '00000000-0000-4000-8000-000000000001'
from public.customers c
cross join (values ('charge', 15000, 'Rice'), ('payment', 5000, null)) as e (kind, amount, note)
where c.name = 'Test Suki One';
