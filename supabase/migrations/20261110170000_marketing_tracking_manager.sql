-- AURIX Marketing & Tracking Manager
-- Applied to Supabase project twjxjczgdyqstlxhuwsr on 2026-11-10.
create table if not exists public.marketing_integration_secrets (
  integration_id uuid primary key references public.marketing_integrations(id) on delete cascade,
  secrets jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.tracking_event_settings (
  event_key text primary key,
  google_ads_enabled boolean not null default false,
  meta_enabled boolean not null default false,
  ga4_enabled boolean not null default true,
  google_ads_conversion_label text,
  conversion_value numeric(12,2),
  currency_code text not null default 'INR' check (currency_code ~ '^[A-Z]{3}$'),
  updated_at timestamptz not null default now()
);
create table if not exists public.marketing_verification_tags (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('google','bing','pinterest','facebook','other')),
  meta_name text not null check (meta_name ~ '^[a-zA-Z0-9._:-]{1,100}$'),
  content text not null check (length(content) between 1 and 500),
  environment text not null default 'production' check (environment in ('all','production','preview')),
  is_enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  unique(provider, meta_name, environment)
);
create table if not exists public.tracking_event_logs (
  id uuid primary key default gen_random_uuid(),
  event_id text not null unique,
  event_name text not null,
  provider text not null,
  delivery_status text not null default 'queued' check (delivery_status in ('queued','sent','failed','skipped')),
  error_code text,
  created_at timestamptz not null default now()
);
alter table public.marketing_integration_secrets enable row level security;
alter table public.tracking_event_settings enable row level security;
alter table public.marketing_verification_tags enable row level security;
alter table public.tracking_event_logs enable row level security;
revoke all on public.marketing_integration_secrets, public.tracking_event_settings, public.marketing_verification_tags, public.tracking_event_logs from anon, authenticated;
grant all on public.marketing_integration_secrets, public.tracking_event_settings, public.marketing_verification_tags, public.tracking_event_logs to service_role;
