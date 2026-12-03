-- Hardening from the Supabase security checklist. Safe to run more than once.

-- SECURITY DEFINER functions in public are callable by everyone by default.
-- RLS policies need is_member/is_admin as `authenticated`; nobody needs to call the trigger function.
revoke execute on function public.is_member(), public.is_admin(), public.handle_new_user() from public, anon;
grant execute on function public.is_member(), public.is_admin() to authenticated;

-- Explicit table access for signed-in clients, in case the project does not auto-expose new tables.
-- Rows are still filtered by RLS; column-limited insert/update grants come from the init migration.
grant usage on schema public to authenticated;
grant select on public.profiles, public.customers, public.products, public.utang_entries, public.customer_balances to authenticated;
grant insert, update on public.products to authenticated;
grant delete on public.customers, public.products to authenticated;
grant usage, select on all sequences in schema public to authenticated;
