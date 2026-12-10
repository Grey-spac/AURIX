-- Contact form submissions are written only by the server using SUPABASE_SECRET_KEY.
-- Public browser roles cannot read or write enquiry records directly.

begin;

create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) <= 254),
  phone text check (phone is null or char_length(phone) <= 30),
  topic text not null check (topic in (
    'General enquiry',
    'Product information',
    'Order status',
    'Shipping and delivery',
    'Returns and refunds',
    'Payment support',
    'Feedback'
  )),
  message text not null check (char_length(message) between 10 and 3000),
  privacy_notice_version text not null,
  privacy_notice_acknowledged_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists contact_inquiries_email_created_idx
  on public.contact_inquiries (email, created_at desc);

create index if not exists contact_inquiries_status_created_idx
  on public.contact_inquiries (status, created_at desc);

alter table public.contact_inquiries enable row level security;
revoke all on public.contact_inquiries from public, anon, authenticated;
grant all on public.contact_inquiries to service_role;

comment on table public.contact_inquiries is
  'Customer enquiries submitted through the AURIX contact form. Server-side writes only; restrict staff access and apply the documented enquiry retention schedule.';

commit;
