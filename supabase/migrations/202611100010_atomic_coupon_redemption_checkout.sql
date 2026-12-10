begin;
alter table public.orders add column if not exists coupon_id uuid references public.coupons(id) on delete set null;
alter table public.orders add column if not exists coupon_code text;
create table if not exists public.coupon_redemptions (
 id uuid primary key default gen_random_uuid(),
 coupon_id uuid not null references public.coupons(id) on delete restrict,
 order_id uuid not null unique references public.orders(id) on delete cascade,
 customer_email text not null,
 discount_amount numeric(12,2) not null check(discount_amount>=0),
 created_at timestamptz not null default now()
);
create index if not exists coupon_redemptions_coupon_email_idx on public.coupon_redemptions(coupon_id,lower(customer_email));
alter table public.coupon_redemptions enable row level security;
revoke all on public.coupon_redemptions from anon,authenticated;
grant all on public.coupon_redemptions to service_role;

create or replace function public.create_store_order(
 p_customer jsonb,p_address jsonb,p_notes text,p_items jsonb,p_coupon_code text default null
) returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 item jsonb; product_row record; variant_row record; coupon_row public.coupons%rowtype;
 qty integer; subtotal_value numeric(12,2):=0; invoice_value text;
 order_row public.orders%rowtype; line_value numeric(12,2); effective_price numeric(12,2);
 result_items jsonb:='[]'::jsonb; item_count integer; selected_variant_id uuid;
 discount_value numeric(12,2):=0; coupon_code_value text:=nullif(upper(trim(coalesce(p_coupon_code,''))),'');
 coupon_customer_id uuid; first_order_count integer; eligible_subtotal numeric(12,2):=0;
begin
 if jsonb_typeof(p_items)<>'array' then raise exception 'Cart items are invalid'; end if;
 item_count:=jsonb_array_length(p_items);
 if item_count<1 or item_count>30 then raise exception 'Cart must contain between 1 and 30 products'; end if;
 if coalesce(p_customer->>'name','')='' or coalesce(p_customer->>'email','')='' or coalesce(p_customer->>'phone','')='' then raise exception 'Customer details are incomplete'; end if;
 if coalesce(p_address->>'line1','')='' or coalesce(p_address->>'city','')='' or coalesce(p_address->>'state','')='' or coalesce(p_address->>'postal_code','') !~ '^\d{6}$' then raise exception 'Delivery address is incomplete'; end if;
 for item in select value from jsonb_array_elements(p_items) loop
  qty:=coalesce((item->>'quantity')::integer,0);
  if qty<1 or qty>20 then raise exception 'Invalid product quantity'; end if;
  selected_variant_id:=nullif(item->>'variant_id','')::uuid;
  select id,name,slug,sku,price,cost_price,stock_quantity,status,category_id into product_row from public.products where slug=item->>'slug' for update;
  if not found or product_row.status<>'active' then raise exception 'Product % is unavailable',item->>'slug'; end if;
  if selected_variant_id is not null then
   select id,product_id,name,sku,price,stock_quantity,is_active into variant_row from public.product_variants where id=selected_variant_id and product_id=product_row.id for update;
   if not found or not variant_row.is_active then raise exception 'Selected product option is unavailable'; end if;
   if variant_row.stock_quantity<qty then raise exception 'Insufficient stock for %',variant_row.name; end if;
   effective_price:=variant_row.price; line_value:=effective_price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'variant_id',variant_row.id,'product_name',product_row.name||' — '||variant_row.name,'sku',coalesce(variant_row.sku,product_row.sku),'quantity',qty,'unit_price',effective_price,'line_total',line_value,'unit_cost_snapshot',product_row.cost_price,'category_id',product_row.category_id));
  else
   if product_row.stock_quantity<qty then raise exception 'Insufficient stock for %',product_row.name; end if;
   effective_price:=product_row.price; line_value:=effective_price*qty;
   result_items:=result_items||jsonb_build_array(jsonb_build_object('product_id',product_row.id,'variant_id',null,'product_name',product_row.name,'sku',product_row.sku,'quantity',qty,'unit_price',effective_price,'line_total',line_value,'unit_cost_snapshot',product_row.cost_price,'category_id',product_row.category_id));
  end if;
  subtotal_value:=subtotal_value+line_value;
 end loop;
 if coupon_code_value is not null then
  select * into coupon_row from public.coupons where upper(code)=coupon_code_value for update;
  if not found or not coupon_row.is_active then raise exception 'This coupon is invalid or inactive'; end if;
  if coupon_row.starts_at is not null and coupon_row.starts_at>now() then raise exception 'This coupon is not active yet'; end if;
  if coupon_row.expires_at is not null and coupon_row.expires_at<now() then raise exception 'This coupon has expired'; end if;
  if coupon_row.max_uses is not null and coupon_row.used_count>=coupon_row.max_uses then raise exception 'This coupon has reached its usage limit'; end if;
  if subtotal_value<coupon_row.min_order_value then raise exception 'Your order does not meet this coupon minimum'; end if;
  if coupon_row.customer_id is not null then
   select id into coupon_customer_id from public.customers where lower(email)=lower(trim(p_customer->>'email')) limit 1;
   if coupon_customer_id is distinct from coupon_row.customer_id then raise exception 'This coupon is not assigned to your account'; end if;
  end if;
  if coupon_row.first_order_only then
   select count(*) into first_order_count from public.orders where lower(email)=lower(trim(p_customer->>'email')) and status<>'cancelled';
   if first_order_count>0 then raise exception 'This coupon is only valid on your first order'; end if;
  end if;
  if coupon_row.applies_to='products' then
   select coalesce(sum((x->>'line_total')::numeric),0) into eligible_subtotal from jsonb_array_elements(result_items) x where (x->>'product_id')::uuid=any(coupon_row.product_ids);
  elsif coupon_row.applies_to='categories' then
   select coalesce(sum((x->>'line_total')::numeric),0) into eligible_subtotal from jsonb_array_elements(result_items) x where nullif(x->>'category_id','null')::uuid=any(coupon_row.category_ids);
  else eligible_subtotal:=subtotal_value; end if;
  if eligible_subtotal<=0 then raise exception 'This coupon does not apply to the items in your cart'; end if;
  if coupon_row.discount_type='percentage' then
   if coupon_row.discount_value>100 then raise exception 'Coupon percentage cannot exceed 100'; end if;
   discount_value:=round(eligible_subtotal*coupon_row.discount_value/100,2);
  else discount_value:=least(eligible_subtotal,coupon_row.discount_value); end if;
  if coupon_row.max_discount is not null then discount_value:=least(discount_value,coupon_row.max_discount); end if;
  discount_value:=least(round(discount_value,2),subtotal_value);
  if discount_value<=0 then raise exception 'This coupon does not provide a valid discount'; end if;
 end if;
 invoice_value:=public.next_invoice_number();
 insert into public.orders(invoice_number,payment_method,email,phone,status,payment_status,subtotal,discount_total,shipping_total,grand_total,currency,shipping_address,notes,coupon_id,coupon_code)
 values(invoice_value,'cod',lower(trim(p_customer->>'email')),trim(p_customer->>'phone'),'pending','pending',subtotal_value,discount_value,0,greatest(0,subtotal_value-discount_value),'INR',p_address||jsonb_build_object('recipient_name',trim(p_customer->>'name')),left(coalesce(p_notes,''),1000),case when coupon_code_value is null then null else coupon_row.id end,coupon_code_value)
 returning * into order_row;
 for item in select value from jsonb_array_elements(result_items) loop
  insert into public.order_items(order_id,product_id,variant_id,product_name,sku,quantity,unit_price,line_total,unit_cost_snapshot,cost_snapshot_at)
  values(order_row.id,(item->>'product_id')::uuid,nullif(item->>'variant_id','')::uuid,item->>'product_name',item->>'sku',(item->>'quantity')::integer,(item->>'unit_price')::numeric,(item->>'line_total')::numeric,nullif(item->>'unit_cost_snapshot','null')::numeric,case when item->>'unit_cost_snapshot' is null or item->>'unit_cost_snapshot'='null' then null else now() end);
  if nullif(item->>'variant_id','') is not null then update public.product_variants set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now() where id=(item->>'variant_id')::uuid;
  else update public.products set stock_quantity=stock_quantity-(item->>'quantity')::integer,updated_at=now() where id=(item->>'product_id')::uuid; end if;
 end loop;
 if coupon_code_value is not null then
  update public.coupons set used_count=used_count+1 where id=coupon_row.id;
  insert into public.coupon_redemptions(coupon_id,order_id,customer_email,discount_amount) values(coupon_row.id,order_row.id,lower(trim(p_customer->>'email')),discount_value);
 end if;
 return jsonb_build_object('order_id',order_row.id,'order_number',order_row.order_number,'invoice_number',order_row.invoice_number,'created_at',order_row.created_at,'subtotal',order_row.subtotal,'discount_total',order_row.discount_total,'coupon_code',order_row.coupon_code,'grand_total',order_row.grand_total,'payment_status',order_row.payment_status,'status',order_row.status,'shipping_address',order_row.shipping_address,'email',order_row.email,'phone',order_row.phone,'customer_name',trim(p_customer->>'name'),'items',result_items,'payment_method','Cash on Delivery request');
end $$;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb,text) to service_role;
revoke all on function public.create_store_order(jsonb,jsonb,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_store_order(jsonb,jsonb,text,jsonb) to service_role;
commit;
