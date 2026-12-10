-- Keep the inventory adjustment, stock movement and admin audit event in one transaction.
-- The legacy five-argument signature remains as a service-role-only wrapper for compatibility.

create or replace function public.admin_adjust_inventory(
  p_product_id uuid,
  p_quantity_delta integer,
  p_reason text,
  p_reference_id uuid,
  p_created_by uuid,
  p_note text
)
returns table (product_id uuid, stock_quantity integer, availability_status text, movement_id uuid)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_stock integer;
  v_availability text;
  v_movement_id uuid;
begin
  if p_quantity_delta is null or p_quantity_delta = 0 then
    raise exception 'Quantity change must be a non-zero whole number';
  end if;

  if p_reason is null or p_reason not in ('admin_adjustment', 'restock', 'damaged', 'returned', 'correction') then
    raise exception 'Unsupported inventory movement reason';
  end if;

  if p_created_by is null then
    raise exception 'An authenticated administrator is required';
  end if;

  update public.products as p
     set stock_quantity = p.stock_quantity + p_quantity_delta,
         availability_status = case
           when p.availability_status = 'coming_soon' then 'coming_soon'
           when p.stock_quantity + p_quantity_delta > 0 then 'available'
           else 'out_of_stock'
         end,
         updated_at = pg_catalog.now()
   where p.id = p_product_id
     and p.stock_quantity + p_quantity_delta >= 0
  returning p.id, p.stock_quantity, p.availability_status
       into product_id, v_stock, v_availability;

  if not found then
    if exists (select 1 from public.products p where p.id = p_product_id) then
      raise exception 'Inventory adjustment would make stock negative';
    end if;
    raise exception 'Product not found';
  end if;

  insert into public.inventory_movements (
    product_id, quantity_delta, reason, reference_id, created_by
  )
  values (
    p_product_id, p_quantity_delta, p_reason, p_reference_id, p_created_by
  )
  returning id into v_movement_id;

  insert into public.admin_activity_log (
    admin_user_id, action, entity_type, entity_id, details
  )
  values (
    p_created_by,
    'inventory_adjusted',
    'product',
    p_product_id,
    pg_catalog.jsonb_build_object(
      'quantity_delta', p_quantity_delta,
      'reason', p_reason,
      'note', nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_note, '')), 500), ''),
      'stock_after', v_stock,
      'movement_id', v_movement_id
    )
  );

  stock_quantity := v_stock;
  availability_status := v_availability;
  movement_id := v_movement_id;
  return next;
end;
$function$;

revoke all on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid, text)
  to service_role;

create or replace function public.admin_adjust_inventory(
  p_product_id uuid,
  p_quantity_delta integer,
  p_reason text,
  p_reference_id uuid default null,
  p_created_by uuid default null
)
returns table (product_id uuid, stock_quantity integer, availability_status text, movement_id uuid)
language sql
security definer
set search_path = ''
as $function$
  select *
    from public.admin_adjust_inventory(
      p_product_id,
      p_quantity_delta,
      p_reason,
      p_reference_id,
      p_created_by,
      null::text
    );
$function$;

revoke all on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.admin_adjust_inventory(uuid, integer, text, uuid, uuid)
  to service_role;
