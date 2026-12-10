-- Atomic order creation: locks inventory, validates server-side prices and creates order + items together.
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
 qty integer;
 subtotal_value numeric(12,2):=0;
 invoice_value text;
 order_row public.orders%rowtype;
 line_value numeric(12,2);
 result_items jsonb:='[]'::jsonb;
 item_count integer;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  select id,name,slug,sku,price,stock_quantity,status into product_row
   from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
  line_value:=product_row.price*qty;
  subtotal_value:=subtotal_value+line_value;
  result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'product_name',product_row.name,'sku',product_row.sku,'quantity',qty,'unit_price',product_row.price,'line_total',line_value));
 end loop;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,payment_method,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes)
 values(invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,0,0,subtotal_value,'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000))
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,product_name,sku,quantity,unit_price,line_total)
  values(order_row.id,(item->>'product_id')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,(item->>'unit_price')::numeric,(item->>'line_total')::numeric);
  update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now()
   where id=(item->>'product_id')::uuid;
 end loop;
 return jsonb_build_object(
  'order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,
  'created_at',order_row.created_at,'subtotal',order_row.subtotal,'grand_total',order_row.grand_total,
  'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,
  'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),
  'items',result_items,'payment_method','Cash on Delivery request'
 );
end;
$$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;
