-- Keep one INSERT policy per role for availability requests.
drop policy if exists "admin inserts or customer requests availability" on public.product_availability_subscriptions;
create policy "authenticated admin or customer requests availability"
on public.product_availability_subscriptions for insert to authenticated
with check (public.is_store_admin() or (
 length(trim(email)) > 0 and exists(select 1 from public.products p where p.id=product_availability_subscriptions.product_id and p.status='active')
));
create policy "anonymous customer requests availability"
on public.product_availability_subscriptions for insert to anon
with check (
 length(trim(email)) > 0 and exists(select 1 from public.products p where p.id=product_availability_subscriptions.product_id and p.status='active')
);
