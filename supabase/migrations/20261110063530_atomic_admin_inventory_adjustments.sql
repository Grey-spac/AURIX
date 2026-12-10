create or replace function public.admin_adjust_inventory(
  p_product_id uuid,
  p_quantity_delta integer,
  p_reason text,
  p_reference_id uuid default null,
  p_created_by uuid default null
)
returns table (product_id uuid, stock_quantity integer, availability_status text, movement_id uuid)
language plpgsql security definer set search_path = public
as $$
declare v_stock integer; v_availability text; v_movement_id uuid;
begin
  if p_quantity_delta is null or p_quantity_delta = 0 then raise exception 'Quantity change must be a non-zero whole number'; end if;
  if p_reason not in ('admin_adjustment','restock','damaged','returned','correction') then raise exception 'Unsupported inventory movement reason'; end if;
  update public.products
     set stock_quantity = stock_quantity + p_quantity_delta,
         availability_status = case when availability_status = 'coming_soon' then 'coming_soon' when stock_quantity + p_quantity_delta > 0 then 'available' else 'out_of_stock' end,
         updated_at = now()
   where id = p_product_id and stock_quantity + p_quantity_delta >= 0
  returning id, stock_quantity, availability_status into product_id, v_stock, v_availability;
  if not found then
    if exists(select 1 from public.products where id = p_product_id) then raise exception 'Inventory adjustment would make stock negative'; end if;
    raise exception 'Product not found';
  end if;
  insert into public.inventory_movements(product_id, quantity_delta, reason, reference_id, created_by)
  values (p_product_id, p_quantity_delta, p_reason, p_reference_id, p_created_by)
  returning id into v_movement_id;
  stock_quantity := v_stock; availability_status := v_availability; movement_id := v_movement_id; return next;
end;
$$;
revoke all on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid) to service_role;
