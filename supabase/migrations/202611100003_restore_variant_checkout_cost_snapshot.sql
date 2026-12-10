-- Restore variant-aware atomic checkout while retaining immutable cost snapshots.
-- The finance migration replaced create_store_order but dropped variant handling.
-- This migration composes both capabilities and keeps all stock/price checks server-side.

begin;

create or replace function public.create_store_order(
 p_customer jsonb,
 p_address jsonb,
 p_notes text,
 p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
 item jsonb;
 product_row record;
 variant_row record;
 qty integer;
 subtotal_value numeric(12,2):=0;
 invoice_value text;
 order_row public.orders%rowtype;
 line_value numeric(12,2);
 effective_price numeric(12,2);
 result_items jsonb:='[]'::jsonb;
 item_count integer;
 selected_variant_id uuid;
begin
 if jsonb_typeof(p_items)<>'array' then
  raise exception 'Cart items are invalid';
 end if;

 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then
  raise exception 'Cart must contain between 1 and 30 products';
 end if;

 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then
  raise exception 'Customer details are incomplete';
 end if;

 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')=''
    or coalesce(p_address->>'postal_code','') !~ '^\\d{6}$' then
  raise exception 'Delivery address is incomplete';
 end if;

 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then
   raise exception 'Invalid product quantity';
  end if;

  selected_variant_id:=nullif(item->>'variant_id','')::uuid;

  select id,name,slug,sku,price,cost_price,stock_quantity,status
   into product_row
   from public.products
   where slug=item->>'slug'
   for update;

  if not found or product_row.status<>'active' then
   raise exception 'Product % is unavailable',item->>'slug';
  end if;

  if selected_variant_id is not null then
   select id,product_id,name,sku,price,stock_quantity,is_active
    into variant_row
    from public.product_variants
    where id=selected_variant_id and product_id=product_row.id
    for update;

   if not found or not variant_row.is_active then
    raise exception 'Selected product option is unavailable';
   end if;
   if variant_row.stock_quantity<qty then
    raise exception 'Insufficient stock for %',variant_row.name;
   end if;

   effective_price:=variant_row.price;
   line_value:=effective_price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object(
    'product_id',product_row.id,
    'variant_id',variant_row.id,
    'product_name',product_row.name||' — '||variant_row.name,
    'sku',coalesce(variant_row.sku,product_row.sku),
    'quantity',qty,
    'unit_price',effective_price,
    'line_total',line_value,
    'unit_cost_snapshot',product_row.cost_price
   ));
  else
   if product_row.stock_quantity<qty then
    raise exception 'Insufficient stock for %',product_row.name;
   end if;

   effective_price:=product_row.price;
   line_value:=effective_price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object(
    'product_id',product_row.id,
    'variant_id',null,
    'product_name',product_row.name,
    'sku',product_row.sku,
    'quantity',qty,
    'unit_price',effective_price,
    'line_total',line_value,
    'unit_cost_snapshot',product_row.cost_price
   ));
  end if;

  subtotal_value:=subtotal_value+line_value;
 end loop;

 invoice_value:=public.next_invoice_number();

 insert into public.orders(
  invoice_number,payment_method,email,phone,status,payment_status,
  subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes
 )
 values(
  invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),
  'pending','pending',subtotal_value,0,0,subtotal_value,'INR',
  p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),
  left(coalesce(p_notes,''),1000)
 )
 returning * into order_row;

 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(
   order_id,product_id,variant_id,product_name,sku,quantity,
   unit_price,line_total,unit_cost_snapshot,cost_snapshot_at
  )
  values(
   order_row.id,
   (item->>'product_id')::uuid,
   nullif(item->>'variant_id','')::uuid,
   item->>'product_name',
   item->>'sku',
   (item->>'quantity')::integer,
   (item->>'unit_price')::numeric,
   (item->>'line_total')::numeric,
   nullif(item->>'unit_cost_snapshot','null')::numeric,
   case
    when item->>'unit_cost_snapshot' is null or item->>'unit_cost_snapshot'='null' then null
    else now()
   end
  );

  if nullif(item->>'variant_id','') is not null then
   update public.product_variants
    set stock_quantity=stock_quantity-(item->>'quantity')::integer,
        updated_at=now()
    where id=(item->>'variant_id')::uuid;
  else
   update public.products
    set stock_quantity=stock_quantity-(item->>'quantity')::integer,
        updated_at=now()
    where id=(item->>'product_id')::uuid;
  end if;
 end loop;

 return jsonb_build_object(
  'order_id',order_row.id,
  'order_number',order_row.order_number,
  'invoice_number',order_row.invoice_number,
  'created_at',order_row.created_at,
  'subtotal',order_row.subtotal,
  'grand_total',order_row.grand_total,
  'payment_status',order_row.payment_status,
  'status',order_row.status,
  'shipping_address',order_row.shipping_address,
  'email',order_row.email,
  'phone',order_row.phone,
  'customer_name',trim(p_customer->>'name'),
  'items',result_items,
  'payment_method','Cash on Delivery request'
 );
end;
$$;

revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;

commit;
notify pgrst,'reload schema';
