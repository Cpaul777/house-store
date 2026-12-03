-- Release 1 schema: profiles (roles), customers, products, utang ledger.
-- Decisions: DEC-004 (RLS), DEC-005 (admin/user), DEC-007 (append-only ledger),
-- DEC-008 (centavos), DEC-015 (stock modes). See docs/project/decisions.md.
--
-- Before applying: Supabase > Authentication > Sign In / Providers > turn OFF
-- "Allow new users to sign up". Otherwise anyone holding the public key could
-- create an account and become a member.

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now()
);

-- Create a profile for every new auth user. Username and role come from
-- app_metadata (only the server can set it), falling back to the email's local part / 'user'.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, role)
  values (
    new.id,
    coalesce(new.raw_app_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_app_meta_data ->> 'role', 'user')
  );
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()))
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

-- ---------------------------------------------------------------- customers
create table public.customers (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) > 0),
  note text,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- products
create table public.products (
  id bigint generated always as identity primary key,
  name text not null unique check (length(trim(name)) > 0),
  cost_centavos integer not null check (cost_centavos >= 0),
  price_centavos integer not null check (price_centavos >= 0),
  -- Counted items use stock_count; status-only items (e.g. cigarette packs) use in_stock.
  tracks_count boolean not null default true,
  stock_count integer check (stock_count >= 0),
  in_stock boolean,
  updated_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now(),
  check (
    (tracks_count and stock_count is not null and in_stock is null)
    or (not tracks_count and in_stock is not null and stock_count is null)
  )
);

create function public.stamp_product() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_by := coalesce(auth.uid(), new.updated_by);
  new.updated_at := now();
  return new;
end $$;

create trigger stamp_product
  before insert or update on public.products
  for each row execute function public.stamp_product();

-- ---------------------------------------------------------------- utang ledger
-- Append-only (DEC-007): no update/delete grants or policies. Fix mistakes with a 'correction'.
create table public.utang_entries (
  id bigint generated always as identity primary key,
  customer_id bigint not null references public.customers (id),
  kind text not null check (kind in ('charge', 'payment', 'correction')),
  -- charge/payment: positive. correction: signed, non-zero (+ raises, - lowers what is owed).
  amount_centavos integer not null check (
    case when kind = 'correction' then amount_centavos <> 0 else amount_centavos > 0 end
  ),
  note text,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create index utang_entries_customer_id_idx on public.utang_entries (customer_id);

-- Mirrors balance() in src/lib/ledger.ts; keep them in sync.
create view public.customer_balances with (security_invoker = true) as
select
  c.id as customer_id,
  c.name,
  coalesce(sum(case e.kind when 'payment' then -e.amount_centavos else e.amount_centavos end), 0)::bigint
    as balance_centavos
from public.customers c
left join public.utang_entries e on e.customer_id = c.id
group by c.id, c.name;

-- ---------------------------------------------------------------- grants
-- Clients may not set who/when columns; defaults and triggers fill them.
revoke insert, update on public.customers from anon, authenticated;
grant insert (name, note), update (name, note) on public.customers to authenticated;

revoke update, delete, truncate on public.utang_entries from anon, authenticated;
revoke insert on public.utang_entries from anon, authenticated;
grant insert (customer_id, kind, amount_centavos, note) on public.utang_entries to authenticated;

-- Profiles are changed only by the server (secret key) via api/users.ts.
revoke insert, update, delete, truncate on public.profiles from anon, authenticated;

-- ---------------------------------------------------------------- row-level security
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.utang_entries enable row level security;

create policy "members read profiles" on public.profiles
  for select to authenticated using ((select public.is_member()));

create policy "members read customers" on public.customers
  for select to authenticated using ((select public.is_member()));
create policy "members add customers" on public.customers
  for insert to authenticated with check ((select public.is_member()));
create policy "members edit customers" on public.customers
  for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy "admins delete customers" on public.customers
  for delete to authenticated using ((select public.is_admin()));

create policy "members read products" on public.products
  for select to authenticated using ((select public.is_member()));
create policy "members add products" on public.products
  for insert to authenticated with check ((select public.is_member()));
create policy "members edit products" on public.products
  for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy "admins delete products" on public.products
  for delete to authenticated using ((select public.is_admin()));

create policy "members read utang" on public.utang_entries
  for select to authenticated using ((select public.is_member()));
create policy "members add utang" on public.utang_entries
  for insert to authenticated with check ((select public.is_member()) and created_by = (select auth.uid()));

-- ---------------------------------------------------------------- first admin
-- Do this AFTER the migration above has run, or no profile row is created.
-- 1. Supabase > Authentication > Users > Add user: email "<username>@users.sarisari.local",
--    a password, and "Auto Confirm User" checked.
-- 2. Then run:  update public.profiles set role = 'admin' where username = '<username>';
