-- Product reviews with optional customer photo attachments.
begin;
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 3 and 100),
  body text not null check (char_length(body) between 10 and 2000),
  image_urls text[] not null default '{}',
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(product_id,user_id)
);
alter table public.product_reviews add column if not exists image_urls text[] not null default '{}';
create index if not exists product_reviews_public_idx on public.product_reviews(product_id,status,created_at desc);
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
grant all on public.product_reviews to service_role;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('product-review-images','product-review-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Public can view product review images" on storage.objects;
create policy "Public can view product review images" on storage.objects for select to public using (bucket_id='product-review-images');
drop policy if exists "Customers can upload product review images" on storage.objects;
create policy "Customers can upload product review images" on storage.objects for insert to authenticated with check (bucket_id='product-review-images' and (storage.foldername(name))[1]=auth.uid()::text);
notify pgrst, 'reload schema';
commit;