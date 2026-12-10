-- Persistent customer wishlist, scoped to the authenticated account.
begin;
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint wishlist_items_user_product_key unique (user_id, product_id)
);
create index if not exists wishlist_items_user_created_idx
  on public.wishlist_items(user_id, created_at desc);
alter table public.wishlist_items enable row level security;
drop policy if exists wishlist_items_select_own on public.wishlist_items;
create policy wishlist_items_select_own on public.wishlist_items
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists wishlist_items_insert_own on public.wishlist_items;
create policy wishlist_items_insert_own on public.wishlist_items
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists wishlist_items_delete_own on public.wishlist_items;
create policy wishlist_items_delete_own on public.wishlist_items
  for delete to authenticated using ((select auth.uid()) = user_id);
revoke all on public.wishlist_items from anon, authenticated;
grant select, insert, delete on public.wishlist_items to authenticated;
commit;
notify pgrst, 'reload schema';
