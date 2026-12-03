-- The api/ functions use the secret key (service_role), which skips RLS but still needs table grants.
-- requireAdmin and the backup read every table; role changes update profiles.role. Safe to run more than once.
grant usage on schema public to service_role;
grant select on public.profiles, public.customers, public.products, public.utang_entries to service_role;
grant update (role) on public.profiles to service_role;
