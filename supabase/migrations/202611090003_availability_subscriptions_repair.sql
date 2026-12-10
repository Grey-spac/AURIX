-- AURIX notification subscriptions and admin activity log repair.
-- Idempotent: safe to run even if either table already exists.
begin;

create table if not exists public.product_availability_subscriptions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  email text not null,
  user_id uuid references auth.users(id) on delete set null,
  is_notified boolean not null default false,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  constraint product_availability_subscriptions_product_email_key unique (product_id, email),
  constraint product_availability_subscriptions_email_not_empty check (length(trim(email)) > 0)
);

alter table public.product_availability_subscriptions enable row level security;

grant select, insert, update, delete on public.product_availability_subscriptions to service_role;
grant insert on public.product_availability_subscriptions to anon, authenticated;
grant select, update on public.product_availability_subscriptions to authenticated;

drop policy if exists "customers request product availability" on public.product_availability_subscriptions;
create policy "customers request product availability"
  on public.product_availability_subscriptions
  for insert to anon, authenticated
  with check (
    length(trim(email)) > 0
    and exists (
      select 1 from public.products p
      where p.id = product_id and p.status = 'active'
    )
  );

drop policy if exists "admins manage availability subscriptions" on public.product_availability_subscriptions;
create policy "admins manage availability subscriptions"
  on public.product_availability_subscriptions
  for all to authenticated
  using (public.is_store_admin())
  with check (public.is_store_admin());

create index if not exists product_availability_subscriptions_pending_idx
  on public.product_availability_subscriptions (product_id, created_at desc)
  where is_notified = false;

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
grant select, insert, update, delete on public.admin_activity_log to service_role;
grant select on public.admin_activity_log to authenticated;

drop policy if exists "admins read activity log" on public.admin_activity_log;
create policy "admins read activity log"
  on public.admin_activity_log
  for select to authenticated
  using (public.is_store_admin());

create index if not exists admin_activity_log_created_idx
  on public.admin_activity_log (created_at desc);

commit;
notify pgrst, 'reload schema';
