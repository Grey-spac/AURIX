-- Set stock to an absolute target under a row lock to prevent concurrent admin edits
-- from applying stale deltas. Stock, movement history and audit logging stay atomic.
create or replace function public.admin_set_product_stock(
  p_product_id uuid,
  p_target_stock integer,
  p_availability_status text,
  p_created_by uuid,
  p_note text
)
returns table (
  product_id uuid,
  stock_quantity integer,
  availability_status text,
  movement_id uuid
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_current_stock integer;
  v_movement_id uuid;
begin
  if p_product_id is null then
    raise exception 'Product is required';
  end if;

  if p_target_stock is null or p_target_stock < 0 then
    raise exception 'Target stock must be a non-negative whole number';
  end if;

  if p_availability_status is null
     or p_availability_status not in ('available', 'out_of_stock', 'coming_soon') then
    raise exception 'Unsupported product availability status';
  end if;

  if p_created_by is null then
    raise exception 'An authenticated administrator is required';
  end if;

  select p.stock_quantity
    into v_current_stock
    from public.products p
   where p.id = p_product_id
   for update;

  if not found then
    raise exception 'Product not found';
  end if;

  if p_target_stock <> v_current_stock then
    select adjustment.movement_id
      into v_movement_id
      from public.admin_adjust_inventory(
        p_product_id,
        p_target_stock - v_current_stock,
        'admin_adjustment',
        null::uuid,
        p_created_by,
        p_note
      ) as adjustment;
  end if;

  update public.products as p
     set availability_status = p_availability_status,
         updated_at = pg_catalog.now()
   where p.id = p_product_id
  returning p.id, p.stock_quantity, p.availability_status
       into product_id, stock_quantity, availability_status;

  movement_id := v_movement_id;
  return next;
end;
$function$;

revoke all on function public.admin_set_product_stock(uuid, integer, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.admin_set_product_stock(uuid, integer, text, uuid, text)
  to service_role;