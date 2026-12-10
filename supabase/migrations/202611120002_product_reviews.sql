-- Customer product reviews: authenticated submissions, admin moderation, public approved reviews only.
begin;
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  title text not null check (char_length(title) between 3 and 100),
  body text not null check (char_length(body) between 10 and 2000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(product_id,user_id)
);
create index if not exists product_reviews_public_idx on public.product_reviews(product_id,status,created_at desc);
alter table public.product_reviews enable row level security;
revoke all on public.product_reviews from anon, authenticated;
grant all on public.product_reviews to service_role;
commit;
