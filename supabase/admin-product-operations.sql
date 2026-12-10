-- AURIX product operations: run once in Supabase SQL Editor after the base schema.
alter table public.products
  add column if not exists availability_status text not null default 'available'
    check (availability_status in ('available','out_of_stock','coming_soon')),
  add column if not exists availability_note text,
  add column if not exists sale_starts_at timestamptz,
  add column if not exists sale_ends_at timestamptz;

create table if not exists public.product_availability_subscriptions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  email text not null,
  user_id uuid references auth.users(id) on delete set null,
  is_notified boolean not null default false,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique(product_id,email)
);
alter table public.product_availability_subscriptions enable row level security;
-- No public read/update/delete policies. Server-side service key is used by the API.
create index if not exists product_availability_product_idx
  on public.product_availability_subscriptions(product_id,is_notified);
create index if not exists products_availability_idx
  on public.products(availability_status,status);

create table if not exists public.admin_activity_log (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.admin_activity_log enable row level security;
drop policy if exists "admins read activity log" on public.admin_activity_log;
create policy "admins read activity log" on public.admin_activity_log
  for select to authenticated using (public.is_store_admin());
drop policy if exists "admins insert activity log" on public.admin_activity_log;
create policy "admins insert activity log" on public.admin_activity_log
  for insert to authenticated with check (public.is_store_admin());
