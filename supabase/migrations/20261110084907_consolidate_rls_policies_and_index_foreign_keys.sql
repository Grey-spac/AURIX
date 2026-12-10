-- Consolidate overlapping permissive policies and index foreign keys flagged by Supabase advisors.
drop policy if exists "admin manages categories" on public.categories;
create policy "admin inserts categories" on public.categories for insert to authenticated with check (public.is_store_admin());
create policy "admin updates categories" on public.categories for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin deletes categories" on public.categories for delete to authenticated using (public.is_store_admin());

drop policy if exists "admin manages products" on public.products;
create policy "admin inserts products" on public.products for insert to authenticated with check (public.is_store_admin());
create policy "admin updates products" on public.products for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin deletes products" on public.products for delete to authenticated using (public.is_store_admin());

drop policy if exists "admin manages product_variants" on public.product_variants;
drop policy if exists product_variants_admin_all on public.product_variants;
create policy "admin inserts product variants" on public.product_variants for insert to authenticated with check (public.is_store_admin());
create policy "admin updates product variants" on public.product_variants for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin deletes product variants" on public.product_variants for delete to authenticated using (public.is_store_admin());

drop policy if exists "admins manage availability subscriptions" on public.product_availability_subscriptions;
drop policy if exists "customers request product availability" on public.product_availability_subscriptions;
create policy "admin reads availability subscriptions" on public.product_availability_subscriptions for select to authenticated using (public.is_store_admin());
create policy "admin inserts or customer requests availability" on public.product_availability_subscriptions for insert to anon, authenticated with check (
 public.is_store_admin() or (
  length(trim(email)) > 0 and exists(select 1 from public.products p where p.id=product_availability_subscriptions.product_id and p.status='active')
 )
);
create policy "admin updates availability subscriptions" on public.product_availability_subscriptions for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
create policy "admin deletes availability subscriptions" on public.product_availability_subscriptions for delete to authenticated using (public.is_store_admin());

create index if not exists idx_admin_activity_log_admin_user_id on public.admin_activity_log (admin_user_id);
create index if not exists idx_admin_login_events_user_id on public.admin_login_events (user_id);
create index if not exists idx_categories_parent_id on public.categories (parent_id);
create index if not exists idx_coupons_customer_id on public.coupons (customer_id);
create index if not exists idx_customer_group_members_user_id on public.customer_group_members (user_id);
create index if not exists idx_customer_notes_created_by on public.customer_notes (created_by);
create index if not exists idx_finance_audit_log_actor_id on public.finance_audit_log (actor_id);
create index if not exists idx_finance_expenses_category_id on public.finance_expenses (category_id);
create index if not exists idx_finance_expenses_created_by on public.finance_expenses (created_by);
create index if not exists idx_finance_gateway_fees_payment_id on public.finance_gateway_fees (payment_id);
create index if not exists idx_inventory_movements_created_by on public.inventory_movements (created_by);
create index if not exists idx_inventory_movements_product_id on public.inventory_movements (product_id);
create index if not exists idx_order_events_created_by on public.order_events (created_by);
create index if not exists idx_order_items_product_id on public.order_items (product_id);
create index if not exists idx_order_items_variant_id on public.order_items (variant_id);
create index if not exists idx_order_notes_created_by on public.order_notes (created_by);
create index if not exists idx_order_notes_order_id on public.order_notes (order_id);
create index if not exists idx_orders_coupon_id on public.orders (coupon_id);
create index if not exists idx_payments_order_id on public.payments (order_id);
create index if not exists idx_product_availability_subscriptions_user_id on public.product_availability_subscriptions (user_id);
create index if not exists idx_product_media_product_id on public.product_media (product_id);
create index if not exists idx_return_requests_order_id on public.return_requests (order_id);
create index if not exists idx_warehouse_stock_product_id on public.warehouse_stock (product_id);
create index if not exists idx_warehouse_stock_variant_id on public.warehouse_stock (variant_id);
create index if not exists idx_wishlist_items_product_id on public.wishlist_items (product_id);
