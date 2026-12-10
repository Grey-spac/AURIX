-- AURIX products availability and merchandising schema repair.
-- Safe to run repeatedly; applies the columns used by the admin dashboard.
begin;

alter table public.products
  add column if not exists availability_status text not null default 'available',
  add column if not exists availability_note text,
  add column if not exists sale_starts_at timestamptz,
  add column if not exists sale_ends_at timestamptz,
  add column if not exists is_featured boolean not null default false,
  add column if not exists is_new boolean not null default false;

alter table public.products
  drop constraint if exists products_availability_status_check;

alter table public.products
  add constraint products_availability_status_check
  check (availability_status in ('available', 'out_of_stock', 'coming_soon'));

create index if not exists products_availability_status_idx
  on public.products (availability_status, stock_quantity);

notify pgrst, 'reload schema';

commit;
