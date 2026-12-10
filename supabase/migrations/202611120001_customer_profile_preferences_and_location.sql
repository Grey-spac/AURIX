-- AURIX customer profile preferences and privacy-conscious location sharing.
-- Apply only after this migration has been reconciled with the live migration history.
begin;

alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists gender text,
  add column if not exists interests text[] not null default '{}',
  add column if not exists personalization_consent boolean not null default false,
  add column if not exists location_city text,
  add column if not exists location_state text,
  add column if not exists location_country text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname='profiles_gender_allowed') then
    alter table public.profiles add constraint profiles_gender_allowed
      check (gender is null or gender in ('female','male','non_binary','self_described'));
  end if;
  if not exists (select 1 from pg_constraint where conname='profiles_dob_not_future') then
    alter table public.profiles add constraint profiles_dob_not_future
      check (date_of_birth is null or date_of_birth <= current_date);
  end if;
end $$;

create table if not exists public.customer_location_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  latitude numeric(5,2) not null check (latitude between -90 and 90),
  longitude numeric(5,2) not null check (longitude between -180 and 180),
  accuracy_m integer,
  consent_source text not null default 'Customer tapped Use my current location',
  updated_at timestamptz not null default now()
);
alter table public.customer_location_shares enable row level security;
revoke all on public.customer_location_shares from anon, authenticated;
grant all on public.customer_location_shares to service_role;

-- Admin visibility is inherited from the existing profiles_select_own_or_admin
-- and profiles_update_own_or_admin policies. Customer records remain self-owned.
notify pgrst, 'reload schema';
commit;
