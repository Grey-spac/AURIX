-- AURIX admin, profiles and availability-notification compatibility.
-- Safe to re-run. Apply this migration in Supabase before using the admin control room.
begin;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text, phone text, avatar_url text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles for select to authenticated
 using (id=auth.uid() or public.is_store_admin());
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check (id=auth.uid());
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles for update to authenticated
 using (id=auth.uid() or public.is_store_admin()) with check (id=auth.uid() or public.is_store_admin());

create or replace function public.handle_new_aurix_profile()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 insert into public.profiles(id,full_name,phone,avatar_url)
 values(new.id,coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name'),
 new.raw_user_meta_data->>'phone',new.raw_user_meta_data->>'avatar_url')
 on conflict(id) do update set
 full_name=coalesce(excluded.full_name,public.profiles.full_name),
 phone=coalesce(excluded.phone,public.profiles.phone),
 avatar_url=coalesce(excluded.avatar_url,public.profiles.avatar_url),updated_at=now();
 return new;
end;
$$;
insert into public.profiles(id,full_name,phone,avatar_url)
select id,coalesce(raw_user_meta_data->>'full_name',raw_user_meta_data->>'name'),raw_user_meta_data->>'phone',raw_user_meta_data->>'avatar_url' from auth.users
on conflict(id) do nothing;
drop trigger if exists on_auth_user_created_aurix_profile on auth.users;
create trigger on_auth_user_created_aurix_profile after insert on auth.users
 for each row execute function public.handle_new_aurix_profile();

alter table public.products
 add column if not exists availability_status text not null default 'available',
 add column if not exists availability_note text,
 add column if not exists sale_starts_at timestamptz,
 add column if not exists sale_ends_at timestamptz,
 add column if not exists is_featured boolean not null default false,
 add column if not exists is_new boolean not null default false;
alter table public.products drop constraint if exists products_availability_status_check;
alter table public.products add constraint products_availability_status_check
 check(availability_status in ('available','out_of_stock','coming_soon'));
create index if not exists products_availability_status_idx on public.products(availability_status,stock_quantity);

create table if not exists public.product_availability_subscriptions (
 id uuid primary key default gen_random_uuid(),
 product_id uuid not null references public.products(id) on delete cascade,
 email text not null, user_id uuid references auth.users(id) on delete set null,
 is_notified boolean not null default false, created_at timestamptz not null default now(),
 notified_at timestamptz, unique(product_id,email)
);
alter table public.product_availability_subscriptions enable row level security;
drop policy if exists "customers request product availability" on public.product_availability_subscriptions;
create policy "customers request product availability" on public.product_availability_subscriptions
 for insert to anon,authenticated with check(email<>'' and exists(
 select 1 from public.products p where p.id=product_id and p.status='active'));
drop policy if exists "admins manage availability subscriptions" on public.product_availability_subscriptions;
create policy "admins manage availability subscriptions" on public.product_availability_subscriptions
 for all to authenticated using(public.is_store_admin()) with check(public.is_store_admin());
create index if not exists product_availability_subscriptions_pending_idx
 on public.product_availability_subscriptions(product_id,created_at desc) where is_notified=false;

create table if not exists public.admin_activity_log (
 id uuid primary key default gen_random_uuid(),
 admin_user_id uuid references auth.users(id) on delete set null,
 action text not null, entity_type text not null, entity_id uuid,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
alter table public.admin_activity_log enable row level security;
drop policy if exists "admins read activity log" on public.admin_activity_log;
create policy "admins read activity log" on public.admin_activity_log for select to authenticated
 using(public.is_store_admin());
create index if not exists admin_activity_log_created_idx on public.admin_activity_log(created_at desc);
commit;
notify pgrst,'reload schema';
