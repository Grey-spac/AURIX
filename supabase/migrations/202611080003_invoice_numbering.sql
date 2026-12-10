-- AURIX non-GST receipt numbering. Review with a qualified Indian tax professional before production.
alter table public.orders add column if not exists invoice_number text unique;
alter table public.orders add column if not exists payment_method text not null default 'cod';
create table if not exists public.invoice_counters (
 invoice_year integer primary key,
 last_number bigint not null default 0
);
alter table public.invoice_counters enable row level security;
create or replace function public.next_invoice_number() returns text
language plpgsql security definer set search_path=public as $$
declare y integer; n bigint;
begin
 y:=extract(year from current_date)::integer;
 insert into public.invoice_counters(invoice_year,last_number) values(y,1)
 on conflict(invoice_year) do update set last_number=public.invoice_counters.last_number+1
 returning last_number into n;
 return 'INV-'||y::text||'-'||lpad(n::text,6,'0');
end;
$$;
revoke all on function public.next_invoice_number() from public,anon,authenticated;
grant execute on function public.next_invoice_number() to service_role;
