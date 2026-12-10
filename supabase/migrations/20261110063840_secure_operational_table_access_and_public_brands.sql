-- Public storefront can read active brands only; writes remain server-admin only.
drop policy if exists "public read active brands" on public.brands;
create policy "public read active brands" on public.brands for select to anon, authenticated using (is_active = true);
revoke insert, update, delete, truncate, references, trigger on public.brands from anon, authenticated;
grant select on public.brands to anon, authenticated;

-- Sensitive operational tables are accessed only through authenticated server routes using service_role.
revoke all on public.inventory_movements from anon, authenticated;
revoke all on public.invoice_counters from anon, authenticated;
revoke all on public.payments from anon, authenticated;
