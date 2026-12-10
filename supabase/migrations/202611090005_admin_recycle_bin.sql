-- AURIX admin recycle bin and data export support.
begin;
alter table public.orders add column if not exists archived_at timestamptz;
alter table public.products add column if not exists archived_at timestamptz;
create index if not exists orders_archived_at_idx on public.orders(archived_at,created_at desc);
create index if not exists products_archived_at_idx on public.products(archived_at,updated_at desc);
commit;
notify pgrst,'reload schema';
