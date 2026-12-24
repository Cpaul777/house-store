-- DEC-022: products may have one photo, and the cost price is optional.

-- Null means "cost not known yet", which is different from a cost of 0.
alter table public.products alter column cost_centavos drop not null;

-- File name in the product-photos bucket. Null means no photo.
alter table public.products add column photo_path text;

-- Public bucket: anyone who has a photo's full URL can open it, so the browser can cache photos.
-- File names are random and only members can list them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 1048576, array['image/jpeg']);

create policy "members add product photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-photos' and (select public.is_member()));

-- Replacing a photo uploads a new file and removes the old one. Removing needs both select and delete.
create policy "members list product photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-photos' and (select public.is_member()));
create policy "members remove product photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-photos' and (select public.is_member()));
