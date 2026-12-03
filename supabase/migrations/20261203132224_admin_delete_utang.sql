-- DEC-018: admins may delete a utang entry. Updates stay forbidden.
grant delete on public.utang_entries to authenticated;
create policy "admins delete utang" on public.utang_entries
  for delete to authenticated using ((select public.is_admin()));
