-- Minimal server-side receipt for optional analytics/advertising choices.
-- Server code writes via SUPABASE_SECRET_KEY; browser roles have no table access.

begin;

create table if not exists public.privacy_consent_records (
  id uuid primary key default gen_random_uuid(),
  visitor_id text not null,
  policy_version integer not null,
  analytics_enabled boolean not null default false,
  advertising_enabled boolean not null default false,
  action text not null check (action in ('accepted_all', 'rejected_optional', 'customized')),
  consent_source text not null default 'website_cookie_preferences',
  created_at timestamptz not null default now()
);

create index if not exists privacy_consent_records_visitor_created_idx
  on public.privacy_consent_records (visitor_id, created_at desc);

alter table public.privacy_consent_records enable row level security;
revoke all on public.privacy_consent_records from public, anon, authenticated;
grant all on public.privacy_consent_records to service_role;

comment on table public.privacy_consent_records is
  'Minimal receipts for optional analytics/advertising choices. Stores an opaque browser reference, category choices, notice version, action and server timestamp; it does not store IP address or user-agent.';

commit;
