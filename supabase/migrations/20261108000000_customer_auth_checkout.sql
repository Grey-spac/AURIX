-- AURIX authenticated customer checkout and account linkage.
begin;
alter table public.customers add column if not exists auth_user_id uuid references auth.users(id) on delete set null;
create unique index if not exists customers_auth_user_id_uidx on public.customers(auth_user_id) where auth_user_id is not null;
create index if not exists customer_addresses_customer_default_idx on public.customer_addresses(customer_id,is_default);
-- Preserve the existing order RPC signature; the server links its returned customer to the verified Auth user.
commit;
