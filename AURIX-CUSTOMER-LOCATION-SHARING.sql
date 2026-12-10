-- AURIX: customer-consented device location sharing
-- Run this once in Supabase SQL Editor. Location is stored only after the signed-in
-- customer taps "Use my current location" and grants browser permission.
create table if not exists public.customer_location_shares (
  user_id uuid primary key references auth.users(id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m integer,
  consent_source text not null default 'Customer initiated browser location request',
  updated_at timestamptz not null default now()
);
alter table public.customer_location_shares enable row level security;
drop policy if exists "Customers can view own shared location" on public.customer_location_shares;
create policy "Customers can view own shared location"
  on public.customer_location_shares for select
  using (auth.uid() = user_id);
-- Writes and admin reads are performed only by the server using SUPABASE_SECRET_KEY.
